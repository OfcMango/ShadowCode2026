"use strict";

const petsById = new Map([
  ["browny", { name: "Browny", type: "Cat", breed: "Domestic shorthair tabby", age: "5" }],
  ["jas", { name: "Jas", type: "Bird", breed: "Budgerigar", age: "2" }],
  ["luna", { name: "Luna", type: "Cat", breed: "Cat", age: "0.25" }],
  ["milo", { name: "Milo", type: "Guinea pig", breed: "Guinea pig", age: "1" }],
  ["snowy", { name: "Snowy", type: "Rabbit", breed: "Rabbit", age: "1" }],
  ["sunny", { name: "Sunny", type: "Hamster", breed: "Hamster", age: "1" }]
]);

const adoptionForm = document.querySelector("#adoption-form");
const applicationStatus = document.querySelector("#application-status");
const certificate = document.querySelector("#application-certificate");
const petNameInput = document.querySelector("#pet_name");
const petId = new URLSearchParams(window.location.search).get("pet");

function populatePetDetails(pet) {
  petNameInput.value = pet.name;
  document.querySelector("#pet_type").value = pet.type;
  document.querySelector("#pet_breed").value = pet.breed;
  document.querySelector("#pet_age").value = pet.age;
}

if (petsById.has(petId)) {
  populatePetDetails(petsById.get(petId));
}

petNameInput.addEventListener("change", () => {
  const enteredName = petNameInput.value.trim().toLowerCase();
  const pet = [...petsById.values()].find((item) => item.name.toLowerCase() === enteredName);
  if (pet) {
    populatePetDetails(pet);
  }
});

adoptionForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitButton = adoptionForm.querySelector('input[type="submit"], button[type="submit"]');
  applicationStatus.textContent = "Submitting your application…";
  applicationStatus.className = "application-status";
  submitButton.disabled = true;

  try {
    const response = await fetch(adoptionForm.action, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
      body: new URLSearchParams(new FormData(adoptionForm))
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || "Your application could not be submitted.");
    }
    if (!result.applicationNumber || !result.petName || !result.applicantName) {
      throw new Error("The application was saved, but its certificate details were not returned.");
    }

    document.querySelector("#certificate-pet").textContent = result.petName;
    document.querySelector("#certificate-applicant").textContent = result.applicantName;
    document.querySelector("#certificate-number").textContent = result.applicationNumber;
    adoptionForm.hidden = true;
    certificate.hidden = false;
    certificate.scrollIntoView({ behavior: "smooth", block: "center" });
  } catch (error) {
    applicationStatus.textContent = error.message || "Could not connect to PetHouse. Please try again.";
    applicationStatus.classList.add("is-error");
    submitButton.disabled = false;
  }
});

document.querySelector("#print-certificate").addEventListener("click", () => {
  window.print();
});
