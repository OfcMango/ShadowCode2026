"""Local web server and form-submission endpoints for PetHouse."""

import argparse
from datetime import date, datetime, timezone
from decimal import Decimal, InvalidOperation
from email.utils import parseaddr
import json
import os
from pathlib import Path
import re
import uuid
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit


ROOT = Path(__file__).resolve().parent
DATA_DIR = Path(os.environ.get("PETHOUSE_DATA_DIR", ROOT / "data")).resolve()
MAX_REQUEST_BYTES = 32 * 1024
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
AVAILABLE_PETS = {
    "Browny": "Cat",
    "Jas": "Bird",
    "Luna": "Cat",
    "Milo": "Guinea pig",
    "Snowy": "Rabbit",
    "Sunny": "Hamster",
}
PET_PHOTOS = {
    "Browny": (
        "Browny_DomesticShortHairTabby.1.jpeg",
        "Browny_DomesticShortHairTabby.2.jpeg",
        "Browny_DomesticShortHairTabby.3.jpeg",
    ),
    "Jas": ("Jas_Budgerigar.1.jpeg", "Jas_Budgerigar.2.jpeg", "Jas_Budgerigar.3.jpeg"),
    "Luna": ("Luna_cat.1.jpeg", "Luna_cat.2.jpeg", "Luna_cat.3.jpeg"),
    "Milo": ("Milo_GuineaPig.1.jpeg", "Milo_GuineaPig.2.jpeg", "Milo_GuineaPig.3.jpeg"),
    "Snowy": ("Snowy_rabbit.1.jpeg", "Snowy_rabbit.2.jpeg", "Snowy_rabbit.3.jpeg"),
    "Sunny": ("Sunny_Hamster.1.jpeg", "Sunny_Hamster.2.jpeg", "Sunny_Hamster.3.jpeg"),
}
VOLUNTEER_INTERESTS = {
    "shelter care",
    "animal socialization",
    "events and outreach",
    "transport",
    "other",
}
LOCAL_FRONTEND_ORIGINS = {
    "http://127.0.0.1:5500",
    "http://localhost:5500",
}


class SubmissionError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


class PetHouseHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        origin = self.headers.get("Origin")
        if origin in LOCAL_FRONTEND_ORIGINS:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
        self.end_headers()
        self.wfile.write(body)

    def read_submission(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError as error:
            raise SubmissionError("Invalid request length.") from error
        if length <= 0:
            raise SubmissionError("A form submission is required.")
        if length > MAX_REQUEST_BYTES:
            raise SubmissionError("The submitted form is too large.", 413)

        body = self.rfile.read(length)
        content_type = self.headers.get_content_type()
        try:
            if content_type == "application/json":
                values = json.loads(body.decode("utf-8"))
                if not isinstance(values, dict):
                    raise SubmissionError("The submitted data must be an object.")
                return values
            if content_type == "application/x-www-form-urlencoded":
                parsed = parse_qs(
                    body.decode("utf-8"),
                    keep_blank_values=True,
                    max_num_fields=20,
                    strict_parsing=False,
                )
                return {key: items[-1] for key, items in parsed.items()}
        except (UnicodeDecodeError, json.JSONDecodeError, ValueError) as error:
            raise SubmissionError("The submitted form could not be read.") from error
        raise SubmissionError("Use a JSON or URL-encoded form submission.", 415)

    @staticmethod
    def read_memories():
        path = DATA_DIR / "memory_book.txt"
        try:
            with path.open("r", encoding="utf-8") as memory_file:
                memories = []
                for line in memory_file:
                    if line.strip():
                        memory = json.loads(line)
                        if not isinstance(memory, dict):
                            raise ValueError("A saved memory is not an object.")
                        memories.append(memory)
                return memories[::-1]
        except FileNotFoundError:
            return []

    def save_memory(self, values):
        cleaned = self.clean_fields(
            values,
            ("petName", "adoptionDate", "moment", "photo"),
            ("title",),
        )
        pet_name = next(
            (name for name in AVAILABLE_PETS if name.casefold() == cleaned["petName"].casefold()),
            None,
        )
        if pet_name is None:
            raise SubmissionError("Choose a pet from the available list.")
        cleaned["petName"] = pet_name
        if cleaned["photo"] not in PET_PHOTOS[pet_name]:
            raise SubmissionError("Choose a photo belonging to the selected pet.")

        try:
            adoption_date = date.fromisoformat(cleaned["adoptionDate"])
        except ValueError as error:
            raise SubmissionError("Enter a valid adoption date.") from error
        if adoption_date.isoformat() != cleaned["adoptionDate"]:
            raise SubmissionError("Enter the adoption date in YYYY-MM-DD format.")
        if adoption_date > date.today():
            raise SubmissionError("Adoption date cannot be in the future.")

        title = cleaned["title"] or "A favorite moment"
        if len(title) > 100:
            raise SubmissionError("Memory title must be 100 characters or fewer.")
        memory = {
            "id": uuid.uuid4().hex,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "petName": pet_name,
            "adoptionDate": adoption_date.isoformat(),
            "title": title,
            "moment": cleaned["moment"],
            "photo": f"images/{cleaned['photo']}",
        }
        try:
            DATA_DIR.mkdir(parents=True, exist_ok=True)
            with (DATA_DIR / "memory_book.txt").open(
                "a", encoding="utf-8", newline="\n"
            ) as memory_file:
                memory_file.write(json.dumps(memory, ensure_ascii=False) + "\n")
        except OSError:
            self.send_json(500, {"ok": False, "error": "The memory could not be saved locally."})
            return

        self.send_json(201, {"ok": True, "memory": memory})

    @staticmethod
    def clean_fields(values, required, optional):
        allowed = set(required) | set(optional)
        cleaned = {}
        for field in allowed:
            value = values.get(field, "")
            if isinstance(value, bool) or not isinstance(value, (str, int, float)):
                raise SubmissionError(f"Invalid value for {field}.")
            value = str(value).strip()
            if len(value) > 2000:
                raise SubmissionError(f"{field} is too long.")
            if field in required and not value:
                raise SubmissionError(f"{field} is required.")
            cleaned[field] = value
        return cleaned

    @staticmethod
    def validate_email(email):
        if len(email) > 254 or not EMAIL_PATTERN.fullmatch(email) or parseaddr(email)[1] != email:
            raise SubmissionError("Enter a valid email address.")

    def save_record(self, filename, values, required, optional):
        cleaned = self.clean_fields(values, required, optional)
        self.validate_email(cleaned["email"])

        if filename == "adoption_details.txt":
            pet_name = next(
                (name for name in AVAILABLE_PETS if name.casefold() == cleaned["petName"].casefold()),
                None,
            )
            if pet_name is None:
                raise SubmissionError("Choose a pet from the available list.")
            cleaned["petName"] = pet_name
            if cleaned["pet_type"].casefold() != AVAILABLE_PETS[pet_name].casefold():
                raise SubmissionError("Pet type does not match the selected pet.")
            try:
                pet_age = Decimal(cleaned["pet_age"])
            except InvalidOperation as error:
                raise SubmissionError("Enter a valid pet age.") from error
            if not pet_age.is_finite() or pet_age < 0 or pet_age > 100:
                raise SubmissionError("Pet age must be between 0 and 100 years.")
            if cleaned["agreement"] != "agree":
                raise SubmissionError("Please agree to the adoption terms.")
        if filename == "volunteer_details.txt" and cleaned["interest"] not in VOLUNTEER_INTERESTS:
            raise SubmissionError("Choose a volunteer area from the list.")

        if filename == "donation_details.txt":
            try:
                amount = Decimal(cleaned["amount"])
            except InvalidOperation as error:
                raise SubmissionError("Enter a valid donation amount.") from error
            if not amount.is_finite() or amount <= 0:
                raise SubmissionError("Donation amount must be greater than zero.")
            cleaned["amount"] = format(amount, "f")

        submitted_at = datetime.now(timezone.utc)
        record = {"submitted_at": submitted_at.isoformat(), **cleaned}
        application_number = None
        if filename == "adoption_details.txt":
            application_number = f"PH-APP-{submitted_at:%Y%m%d}-{uuid.uuid4().hex.upper()}"
            record["application_number"] = application_number
        try:
            DATA_DIR.mkdir(parents=True, exist_ok=True)
            with (DATA_DIR / filename).open("a", encoding="utf-8", newline="\n") as data_file:
                data_file.write(json.dumps(record, ensure_ascii=False) + "\n")
        except OSError:
            self.send_json(500, {"ok": False, "error": "The submission could not be saved locally."})
            return

        response = {"ok": True, "message": "Submission recorded."}
        if application_number:
            response.update(
                {
                    "applicationNumber": application_number,
                    "petName": cleaned["petName"],
                    "applicantName": cleaned["fullName"],
                }
            )
        self.send_json(201, response)

    def do_POST(self):
        path = urlsplit(self.path).path
        if path == "/api/memories":
            try:
                self.save_memory(self.read_submission())
            except SubmissionError as error:
                self.send_json(error.status, {"ok": False, "error": str(error)})
            return

        endpoints = {
            "/api/adoptions": (
                "adoption_details.txt",
                (
                    "petName",
                    "pet_type",
                    "pet_age",
                    "fullName",
                    "address",
                    "phone",
                    "email",
                    "adoption_reason",
                    "pet_experience",
                    "agreement",
                ),
                (
                    "pet_breed",
                    "pet_gender",
                    "house_type",
                    "has_yard",
                    "other_pets",
                    "children",
                    "vet_reference",
                ),
            ),
            "/api/donations": (
                "donation_details.txt",
                ("donorName", "email", "amount"),
                ("message",),
            ),
            "/api/volunteers": (
                "volunteer_details.txt",
                ("fullName", "email", "interest"),
                ("phone", "availability", "message"),
            ),
        }
        endpoint = endpoints.get(path)
        if endpoint is None:
            self.send_json(404, {"ok": False, "error": "Unknown submission endpoint."})
            return

        try:
            values = self.read_submission()
            filename, required, optional = endpoint
            self.save_record(filename, values, required, optional)
        except SubmissionError as error:
            self.send_json(error.status, {"ok": False, "error": str(error)})

    def do_GET(self):
        if urlsplit(self.path).path == "/api/memories":
            try:
                self.send_json(200, {"memories": self.read_memories()})
            except OSError:
                self.send_json(500, {"ok": False, "error": "The memory book could not be read."})
            except (json.JSONDecodeError, ValueError):
                self.send_json(500, {"ok": False, "error": "The saved memory book contains invalid data."})
            return
        super().do_GET()


def main():
    parser = argparse.ArgumentParser(description="Run the local PetHouse website.")
    parser.add_argument("--host", default="127.0.0.1", help="Interface to bind to (default: 127.0.0.1)")
    parser.add_argument("--port", type=int, default=8000, help="Port to listen on (default: 8000)")
    args = parser.parse_args()

    server = ThreadingHTTPServer((args.host, args.port), PetHouseHandler)
    print(f"PetHouse is running at http://{args.host}:{args.port}/ (Ctrl+C to stop)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping PetHouse.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()