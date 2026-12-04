"use strict";

const pets = [
  {
    id: "browny",
    name: "Browny",
    species: "Cat",
    breed: "Domestic shorthair tabby",
    age: "5 years",
    images: [
      "Browny_DomesticShortHairTabby.1.jpeg",
      "Browny_DomesticShortHairTabby.2.jpeg",
      "Browny_DomesticShortHairTabby.3.jpeg"
    ],
    description: "Browny is a five-year-old tabby looking for a caring home. Ask our team about Browny’s personality, health, and adoption needs."
  },
  {
    id: "jas",
    name: "Jas",
    species: "Bird",
    breed: "Budgerigar",
    age: "2 years",
    images: [
      "Jas_Budgerigar.1.jpeg",
      "Jas_Budgerigar.2.jpeg",
      "Jas_Budgerigar.3.jpeg"
    ],
    description: "Jas is a two-year-old budgerigar. Our team can tell you more about Jas’s care routine and the home environment that would be a good fit."
  },
  {
    id: "luna",
    name: "Luna",
    species: "Cat",
    breed: "Cat",
    age: "3 months",
    images: ["Luna_cat.1.jpeg", "Luna_cat.2.jpeg", "Luna_cat.3.jpeg"],
    description: "Luna is a three-month-old kitten. Ask our team about kitten care, health, and what Luna will need while growing up."
  },
  {
    id: "milo",
    name: "Milo",
    species: "Guinea pig",
    breed: "Guinea pig",
    age: "1 year",
    images: [
      "Milo_GuineaPig.1.jpeg",
      "Milo_GuineaPig.2.jpeg",
      "Milo_GuineaPig.3.jpeg"
    ],
    description: "Milo is a one-year-old guinea pig. Our team can help you learn about guinea pig companionship, housing, and daily care."
  },
  {
    id: "snowy",
    name: "Snowy",
    species: "Rabbit",
    breed: "Rabbit",
    age: "1 year",
    images: ["Snowy_rabbit.1.jpeg", "Snowy_rabbit.2.jpeg", "Snowy_rabbit.3.jpeg"],
    description: "Snowy is a one-year-old rabbit. Get in touch to learn about rabbit-proofing your home and Snowy’s individual care needs."
  },
  {
    id: "sunny",
    name: "Sunny",
    species: "Hamster",
    breed: "Hamster",
    age: "1 year",
    images: [
      "Sunny_Hamster.1.jpeg",
      "Sunny_Hamster.2.jpeg",
      "Sunny_Hamster.3.jpeg"
    ],
    description: "Sunny is a one-year-old hamster. Our team can share more about Sunny’s routine and suitable habitat."
  }
];

const petGrid = document.querySelector("#pet-grid");
const searchInput = document.querySelector("#pet-search");
const speciesFilter = document.querySelector("#species-filter");
const resultCount = document.querySelector("#pet-count");
const noPetsMessage = document.querySelector("#no-pets");
const imageDialog = document.querySelector("#image-dialog");
const dialogImage = document.querySelector("#dialog-image");
const dialogCaption = document.querySelector("#dialog-caption");
const resourceGrid = document.querySelector("#resource-grid");
const resourceSearch = document.querySelector("#resource-search");
const resourceCategory = document.querySelector("#resource-category");
const resourceCount = document.querySelector("#resource-count");
const resourceStatus = document.querySelector("#resource-status");
const resourceEmpty = document.querySelector("#resource-empty");
const basketCount = document.querySelector("#basket-count");
const basketEmpty = document.querySelector("#basket-empty");
const basketItems = document.querySelector("#basket-items");
const basketTotal = document.querySelector("#basket-total");
const basketRequest = document.querySelector("#basket-request");
const basketClear = document.querySelector("#basket-clear");
const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0
});
let resources = [];
const basket = new Map();

function renderPetCards() {
  const search = searchInput.value.trim().toLowerCase();
  const species = speciesFilter.value;
  const matches = pets.filter((pet) => {
    const matchesSearch = `${pet.name} ${pet.species} ${pet.breed}`.toLowerCase().includes(search);
    const matchesSpecies = species === "all" || pet.species.toLowerCase() === species;
    return matchesSearch && matchesSpecies;
  });

  petGrid.innerHTML = matches.map((pet) => `
    <article class="pet-card">
      <button class="pet-photo image-trigger" type="button" data-enlarge
        data-src="images/${pet.images[0]}" data-caption="${pet.name} — ${pet.breed}"
        aria-label="Enlarge the photo of ${pet.name}">
        <img src="images/${pet.images[0]}" alt="${pet.name}, ${pet.age} ${pet.breed}" loading="lazy">
        <span class="zoom-hint" aria-hidden="true">⌕</span>
      </button>
      <div class="pet-card-copy">
        <div class="pet-card-title"><div><h3>${pet.name}</h3><p>${pet.breed}</p></div><span class="pet-age">${pet.age}</span></div>
        <a class="button button-outline button-full" href="?pet=${pet.id}" aria-label="See ${pet.name}'s profile">Meet ${pet.name} <span aria-hidden="true">→</span></a>
      </div>
    </article>
  `).join("");

  resultCount.textContent = `${matches.length} ${matches.length === 1 ? "pet" : "pets"} found`;
  noPetsMessage.hidden = matches.length > 0;
}

function validateResources(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("The resource catalog must contain at least one product.");
  }
  const ids = new Set();
  for (const item of items) {
    const validItem = item && typeof item === "object"
      && typeof item.id === "string" && item.id.trim()
      && typeof item.name === "string" && item.name.trim()
      && typeof item.category === "string" && item.category.trim()
      && typeof item.description === "string" && item.description.trim()
      && typeof item.image === "string" && item.image.trim()
      && typeof item.imageAlt === "string" && item.imageAlt.trim()
      && Number.isFinite(item.price) && Number.isFinite(item.originalPrice)
      && item.price > 0 && item.originalPrice > item.price;
    if (!validItem || ids.has(item.id)) {
      throw new Error("The resource catalog contains an invalid or duplicate product.");
    }
    ids.add(item.id);
  }
  return items;
}

function renderResourceFilters() {
  const categories = [...new Set(resources.map((item) => item.category))]
    .sort((left, right) => left.localeCompare(right));
  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    resourceCategory.append(option);
  });
}

function createResourceCard(item) {
  const card = document.createElement("article");
  card.className = "resource-card";

  const imageWrap = document.createElement("div");
  imageWrap.className = "resource-image-wrap";
  const image = document.createElement("img");
  image.src = item.image;
  image.alt = item.imageAlt;
  image.loading = "lazy";
  image.addEventListener("error", () => {
    const message = document.createElement("span");
    message.className = "resource-image-error";
    message.textContent = "Product image could not be loaded.";
    image.replaceWith(message);
  }, { once: true });
  imageWrap.append(image);

  const content = document.createElement("div");
  content.className = "resource-card-copy";
  const category = document.createElement("span");
  category.className = "resource-category-tag";
  category.textContent = item.category;
  const title = document.createElement("h3");
  title.textContent = item.name;
  const description = document.createElement("p");
  description.textContent = item.description;

  const priceRow = document.createElement("div");
  priceRow.className = "resource-price-row";
  const prices = document.createElement("div");
  prices.className = "resource-prices";
  const originalPrice = document.createElement("s");
  originalPrice.textContent = currency.format(item.originalPrice);
  const salePrice = document.createElement("strong");
  salePrice.textContent = currency.format(item.price);
  prices.append(originalPrice, salePrice);
  const discount = document.createElement("span");
  discount.className = "resource-discount";
  discount.textContent = `${Math.round((1 - item.price / item.originalPrice) * 100)}% off`;
  priceRow.append(prices, discount);

  const addButton = document.createElement("button");
  addButton.className = "button button-primary button-full";
  addButton.type = "button";
  addButton.dataset.resourceAction = "add";
  addButton.dataset.resourceId = item.id;
  addButton.textContent = "Add to basket";
  addButton.setAttribute("aria-label", `Add ${item.name} to basket`);

  content.append(category, title, description, priceRow, addButton);
  card.append(imageWrap, content);
  return card;
}

function renderResources() {
  const search = resourceSearch.value.trim().toLowerCase();
  const selectedCategory = resourceCategory.value;
  const matches = resources.filter((item) => {
    const searchableText = `${item.name} ${item.category} ${item.description}`.toLowerCase();
    return searchableText.includes(search)
      && (selectedCategory === "all" || item.category === selectedCategory);
  });
  resourceGrid.replaceChildren(...matches.map(createResourceCard));
  resourceCount.textContent = `${matches.length} ${matches.length === 1 ? "item" : "items"} found`;
  resourceEmpty.hidden = matches.length > 0;
}

function renderBasket() {
  const count = [...basket.values()].reduce((sum, quantity) => sum + quantity, 0);
  const total = [...basket.entries()].reduce((sum, [id, quantity]) => {
    const item = resources.find((resource) => resource.id === id);
    return sum + item.price * quantity;
  }, 0);
  basketCount.textContent = `(${count})`;
  basketTotal.textContent = currency.format(total);
  basketEmpty.hidden = count > 0;
  basketItems.hidden = count === 0;
  basketClear.disabled = count === 0;
  basketRequest.disabled = count === 0;

  const rows = [...basket.entries()].map(([id, quantity]) => {
    const item = resources.find((resource) => resource.id === id);
    const row = document.createElement("li");
    row.className = "basket-item";
    const name = document.createElement("span");
    name.className = "basket-item-name";
    name.textContent = item.name;
    const controls = document.createElement("div");
    controls.className = "basket-item-controls";
    const decrease = document.createElement("button");
    decrease.type = "button";
    decrease.textContent = "−";
    decrease.dataset.basketAction = "decrease";
    decrease.dataset.resourceId = id;
    decrease.setAttribute("aria-label", `Remove one ${item.name} from basket`);
    const quantityText = document.createElement("span");
    quantityText.textContent = String(quantity);
    const increase = document.createElement("button");
    increase.type = "button";
    increase.textContent = "+";
    increase.dataset.basketAction = "increase";
    increase.dataset.resourceId = id;
    increase.setAttribute("aria-label", `Add one ${item.name} to basket`);
    controls.append(decrease, quantityText, increase);
    const lineTotal = document.createElement("strong");
    lineTotal.textContent = currency.format(item.price * quantity);
    row.append(name, controls, lineTotal);
    return row;
  });
  basketItems.replaceChildren(...rows);
}

async function loadResources() {
  resourceStatus.textContent = "Loading the resource catalog…";
  resourceStatus.className = "form-status";
  try {
    const response = await fetch(new URL("resources.json", window.location.href));
    if (!response.ok) {
      throw new Error(`The resource catalog could not be loaded (HTTP ${response.status}).`);
    }
    resources = validateResources(await response.json());
    renderResourceFilters();
    renderResources();
    renderBasket();
    resourceStatus.textContent = `${resources.length} products loaded.`;
    resourceStatus.classList.add("is-success");
  } catch (error) {
    resourceStatus.textContent = window.location.protocol === "file:"
      ? "The catalog needs an HTTP server. Run python server.py, then open http://127.0.0.1:8000/."
      : error.message || "The resource catalog could not be loaded.";
    resourceStatus.classList.add("is-error");
  }
}

resourceSearch.addEventListener("input", renderResources);
resourceCategory.addEventListener("change", renderResources);
resourceGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-resource-action='add']");
  if (!button) {
    return;
  }
  const item = resources.find((resource) => resource.id === button.dataset.resourceId);
  if (!item) {
    throw new Error("The selected product is no longer available.");
  }
  basket.set(item.id, (basket.get(item.id) || 0) + 1);
  renderBasket();
});
basketItems.addEventListener("click", (event) => {
  const button = event.target.closest("[data-basket-action]");
  if (!button) {
    return;
  }
  const id = button.dataset.resourceId;
  const quantity = basket.get(id);
  if (!quantity) {
    return;
  }
  if (button.dataset.basketAction === "increase") {
    basket.set(id, quantity + 1);
  } else if (quantity === 1) {
    basket.delete(id);
  } else {
    basket.set(id, quantity - 1);
  }
  renderBasket();
});
basketClear.addEventListener("click", () => {
  basket.clear();
  renderBasket();
});
basketRequest.addEventListener("click", () => {
  if (basket.size === 0) {
    return;
  }
  const orderLines = [...basket.entries()].map(([id, quantity]) => {
    const item = resources.find((resource) => resource.id === id);
    return `${item.name} x ${quantity} — ${currency.format(item.price * quantity)}`;
  });
  const total = [...basket.entries()].reduce((sum, [id, quantity]) => {
    const item = resources.find((resource) => resource.id === id);
    return sum + item.price * quantity;
  }, 0);
  const body = `Hello PetHouse,\n\nI would like to ask about these items:\n${orderLines.join("\n")}\n\nSample subtotal: ${currency.format(total)}\nPlease confirm stock and final pricing.`;
  window.location.href = `mailto:petsadaptation101@gmail.com?subject=${encodeURIComponent("PetHouse supplies order inquiry")}&body=${encodeURIComponent(body)}`;
});

function getPetById(id) {
  return pets.find((pet) => pet.id === id);
}

function renderPetDetail(pet) {
  const detail = document.querySelector("#pet-detail");
  detail.innerHTML = `
    <div class="content-wrap section-space">
      <a class="back-link" href="#adopt"><span aria-hidden="true">←</span> Back to all pets</a>
      <div class="detail-layout">
        <div class="detail-copy">
          <p class="eyebrow">Meet your new companion</p>
          <h1>${pet.name}</h1>
          <p class="detail-intro">${pet.description}</p>
          <dl class="pet-facts">
            <div><dt>Animal</dt><dd>${pet.species}</dd></div>
            <div><dt>Breed</dt><dd>${pet.breed}</dd></div>
            <div><dt>Age</dt><dd>${pet.age}</dd></div>
          </dl>
          <p class="detail-note">Every pet is unique. Contact us to ask about health records, personality, and arranging a visit.</p>
          <div class="detail-actions">
            <a class="button button-primary" href="form.html?pet=${encodeURIComponent(pet.id)}">Start adoption form <span aria-hidden="true">→</span></a>
            <a class="button button-light" href="#contact">Ask us a question</a>
          </div>
        </div>
        <section class="detail-gallery" aria-label="Photos of ${pet.name}">
          <h2>More of ${pet.name}</h2>
          <p>Select any photo to enlarge it.</p>
          <div class="gallery-grid">
            ${pet.images.map((image, index) => `
              <button class="gallery-image image-trigger" type="button" data-enlarge
                data-src="images/${image}" data-caption="${pet.name} — photo ${index + 1}"
                aria-label="Enlarge photo ${index + 1} of ${pet.name}">
                <img src="images/${image}" alt="${pet.name}, photo ${index + 1}" loading="lazy">
              </button>
            `).join("")}
          </div>
        </section>
      </div>
    </div>
  `;
}

function renderRoute() {
  const hashPage = window.location.hash.slice(1).toLowerCase();
  const knownPages = ["home", "about", "adopt", "supplies", "memory-book", "donate", "contact", "emergency"];
  const page = knownPages.includes(hashPage) ? hashPage : "";
  if (page && new URLSearchParams(window.location.search).has("pet")) {
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete("pet");
    window.history.replaceState(null, "", `${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`);
  }
  const pet = !page ? getPetById(new URLSearchParams(window.location.search).get("pet")) : null;
  const selectedPage = pet ? "pet-detail" : (page || "home");

  document.querySelectorAll(".page-section").forEach((section) => {
    section.hidden = section.id !== selectedPage;
  });
  document.querySelectorAll("[data-page-link]").forEach((link) => {
    const active = link.dataset.pageLink === (pet ? "adopt" : selectedPage);
    if (active) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });

  if (pet) {
    renderPetDetail(pet);
    document.title = `${pet.name} | PetHouse`;
  } else {
    const titles = {
      home: "Adopt, Care, Love",
      supplies: "Pet Food & Essentials",
      "memory-book": "Pet Memory Book",
      emergency: "Emergency Guide"
    };
    document.title = `${titles[selectedPage] || selectedPage[0].toUpperCase() + selectedPage.slice(1)} | PetHouse`;
  }
  document.querySelector("#primary-navigation").classList.remove("is-open");
  document.querySelector(".menu-toggle").setAttribute("aria-expanded", "false");
  if (selectedPage === "memory-book") {
    loadMemories();
  }
}

function openEnlargedImage(button) {
  dialogImage.src = button.dataset.src;
  dialogImage.alt = button.querySelector("img")?.alt || button.dataset.caption || "Enlarged photo";
  dialogCaption.textContent = button.dataset.caption || "";
  imageDialog.showModal();
}

searchInput.addEventListener("input", renderPetCards);
speciesFilter.addEventListener("change", renderPetCards);

document.addEventListener("click", (event) => {
  const imageButton = event.target.closest("[data-enlarge]");
  if (imageButton) {
    openEnlargedImage(imageButton);
  }
});

imageDialog.addEventListener("click", (event) => {
  if (event.target === imageDialog) {
    imageDialog.close();
  }
});

document.querySelector(".menu-toggle").addEventListener("click", (event) => {
  const button = event.currentTarget;
  const navigation = document.querySelector("#primary-navigation");
  const isOpen = button.getAttribute("aria-expanded") === "true";
  button.setAttribute("aria-expanded", String(!isOpen));
  navigation.classList.toggle("is-open", !isOpen);
});

document.querySelector("#primary-navigation").addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    document.querySelector("#primary-navigation").classList.remove("is-open");
    document.querySelector(".menu-toggle").setAttribute("aria-expanded", "false");
  }
});

async function submitLocalForm(form, status, successMessage) {
  const submitButton = form.querySelector('button[type="submit"]');
  status.textContent = "Submitting…";
  status.className = "form-status";
  submitButton.disabled = true;

  try {
    const response = await fetch(form.action, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
      body: new URLSearchParams(new FormData(form))
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || "Your information could not be saved.");
    }
    status.textContent = successMessage;
    status.classList.add("is-success");
    form.reset();
  } catch (error) {
    status.textContent = error.message || "Could not connect to PetHouse. Please try again.";
    status.classList.add("is-error");
  } finally {
    submitButton.disabled = false;
  }
}

document.querySelector("#donation-form").addEventListener("submit", (event) => {
  event.preventDefault();
  submitLocalForm(
    event.currentTarget,
    document.querySelector("#donation-status"),
    "Thank you! Your donation details have been recorded locally."
  );
});

document.querySelector("#volunteer-form").addEventListener("submit", (event) => {
  event.preventDefault();
  submitLocalForm(
    event.currentTarget,
    document.querySelector("#volunteer-status"),
    "Thank you! Your volunteer interest has been recorded locally."
  );
});

const memoryForm = document.querySelector("#memory-form");
const isPetHousePythonServer = ["localhost", "127.0.0.1"].includes(window.location.hostname)
  && window.location.port === "8000";
const memoryApiUrl = isPetHousePythonServer
  ? new URL("/api/memories", window.location.origin).href
  : null;
const memoryStorageKey = "pethouse.memoryBook.v1";
const sampleMemory = {
  id: "sample-luna-first-sunny-afternoon",
  petName: "Luna",
  adoptionDate: "2025-06-14",
  title: "Sample: Our first sunny afternoon",
  moment: "Example memory: Luna explored her new home, then curled up in a warm patch of sunlight for a nap. A little reminder that she already feels safe here.",
  photo: "images/Luna_cat.1.jpeg"
};
if (memoryApiUrl) {
  memoryForm.action = memoryApiUrl;
}
const memoryPetSelect = document.querySelector("#memory-pet");
const memoryPhotoSelect = document.querySelector("#memory-photo");
const memoryPhotoPreview = document.querySelector("#memory-photo-preview");
const memoryPreviewButton = document.querySelector("#memory-preview-button");
const memoryPreviewImage = document.querySelector("#memory-preview-image");
const memoryGrid = document.querySelector("#memory-grid");
const memoryEmptyState = document.querySelector("#memory-empty");
const memoryLoadStatus = document.querySelector("#memory-load-status");
const memoryFormStatus = document.querySelector("#memory-form-status");
const memoryAdoptionDate = document.querySelector("#memory-adoption-date");
const localToday = new Date();
memoryAdoptionDate.max = `${localToday.getFullYear()}-${String(localToday.getMonth() + 1).padStart(2, "0")}-${String(localToday.getDate()).padStart(2, "0")}`;

async function readMemoryApiResponse(response, fallbackMessage) {
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    throw new Error("PetHouse returned an unexpected response while accessing the Memory Book.");
  }
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || fallbackMessage);
  }
  return result;
}

function readLocalMemories() {
  const savedMemories = localStorage.getItem(memoryStorageKey);
  const memories = savedMemories === null ? [] : JSON.parse(savedMemories);
  if (!Array.isArray(memories) || memories.some((memory) =>
    !memory || typeof memory !== "object"
    || typeof memory.id !== "string"
    || typeof memory.petName !== "string"
    || typeof memory.adoptionDate !== "string"
    || typeof memory.title !== "string"
    || typeof memory.moment !== "string"
    || typeof memory.photo !== "string"
  )) {
    throw new Error("The locally saved Memory Book contains invalid data.");
  }
  if (!memories.some((memory) => memory.id === sampleMemory.id)) {
    memories.push(sampleMemory);
    localStorage.setItem(memoryStorageKey, JSON.stringify(memories));
  }
  return memories;
}

function saveLocalMemory(memory) {
  const memories = readLocalMemories();
  memories.unshift(memory);
  localStorage.setItem(memoryStorageKey, JSON.stringify(memories));
}

function renderMemories(memories) {
  memoryGrid.replaceChildren(...memories.map(createMemoryCard));
  memoryEmptyState.hidden = memories.length > 0;
  memoryLoadStatus.textContent = "";
}

function isMemoryApiUnavailable(response) {
  return response.status === 404
    || !(response.headers.get("content-type") || "").toLowerCase().includes("application/json");
}

function updateMemoryPhotoPreview() {
  const filename = memoryPhotoSelect.value;
  memoryPhotoPreview.hidden = !filename;
  if (!filename) {
    return;
  }
  const pet = pets.find((item) => item.name === memoryPetSelect.value);
  const src = `images/${filename}`;
  memoryPreviewButton.dataset.src = src;
  memoryPreviewButton.dataset.caption = `${pet.name} — selected memory photo`;
  memoryPreviewImage.src = src;
  memoryPreviewImage.alt = `${pet.name} — selected photo`;
}

function updateMemoryPhotoOptions() {
  const pet = pets.find((item) => item.name === memoryPetSelect.value);
  memoryPhotoSelect.replaceChildren();

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = pet ? "Choose a photo" : "Choose a pet first";
  memoryPhotoSelect.append(placeholder);
  memoryPhotoSelect.disabled = !pet;

  if (pet) {
    pet.images.forEach((filename, index) => {
      const option = document.createElement("option");
      option.value = filename;
      option.textContent = `Photo ${index + 1}`;
      memoryPhotoSelect.append(option);
    });
  }
  updateMemoryPhotoPreview();
}

function createMemoryCard(memory) {
  const card = document.createElement("article");
  card.className = "memory-card";

  const photoButton = document.createElement("button");
  photoButton.type = "button";
  photoButton.className = "memory-card-photo image-trigger";
  photoButton.setAttribute("data-enlarge", "");
  photoButton.dataset.src = memory.photo;
  photoButton.dataset.caption = `${memory.petName} — ${memory.title}`;
  photoButton.setAttribute("aria-label", `Enlarge ${memory.petName}'s memory photo`);

  const photo = document.createElement("img");
  photo.src = memory.photo;
  photo.alt = `${memory.petName} — ${memory.title}`;
  photo.loading = "lazy";
  photoButton.append(photo);
  card.append(photoButton);

  const content = document.createElement("div");
  content.className = "memory-card-content";
  const petName = document.createElement("span");
  petName.className = "memory-pet-name";
  petName.textContent = memory.petName;

  const adoptionDate = document.createElement("time");
  adoptionDate.className = "memory-adoption-date";
  adoptionDate.dateTime = memory.adoptionDate;
  adoptionDate.textContent = `Adopted ${new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(new Date(`${memory.adoptionDate}T00:00:00`))}`;

  const title = document.createElement("h3");
  title.textContent = memory.title;
  const moment = document.createElement("p");
  moment.textContent = memory.moment;
  content.append(petName, adoptionDate, title, moment);
  card.append(content);
  return card;
}

async function loadMemories() {
  memoryLoadStatus.textContent = "Loading your memory book…";
  memoryLoadStatus.className = "form-status";
  try {
    if (!memoryApiUrl) {
      renderMemories(readLocalMemories());
      return;
    }

    let response;
    try {
      response = await fetch(memoryApiUrl);
    } catch (error) {
      if (!(error instanceof TypeError)) {
        throw error;
      }
      renderMemories(readLocalMemories());
      return;
    }
    if (isMemoryApiUnavailable(response)) {
      renderMemories(readLocalMemories());
      return;
    }
    const result = await readMemoryApiResponse(response, "The memory book could not be loaded.");
    if (!Array.isArray(result.memories)) {
      throw new Error("The server returned an invalid memory book.");
    }
    renderMemories(result.memories);
  } catch (error) {
    memoryLoadStatus.textContent = error.message || "Could not connect to PetHouse. Please try again.";
    memoryLoadStatus.classList.add("is-error");
  }
}

memoryPetSelect.addEventListener("change", updateMemoryPhotoOptions);
memoryPhotoSelect.addEventListener("change", updateMemoryPhotoPreview);
updateMemoryPhotoOptions();

memoryForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitButton = memoryForm.querySelector('button[type="submit"]');
  memoryFormStatus.textContent = "Saving your memory…";
  memoryFormStatus.className = "form-status";
  submitButton.disabled = true;

  try {
    const formValues = new FormData(memoryForm);
    const memory = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      petName: formValues.get("petName"),
      adoptionDate: formValues.get("adoptionDate"),
      title: formValues.get("title") || "A favorite moment",
      moment: formValues.get("moment"),
      photo: `images/${formValues.get("photo")}`
    };
    if (memoryApiUrl) {
      let response;
      try {
        response = await fetch(memoryApiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
          body: new URLSearchParams(formValues)
        });
      } catch (error) {
        if (!(error instanceof TypeError)) {
          throw error;
        }
        saveLocalMemory(memory);
      }
      if (response && isMemoryApiUnavailable(response)) {
        saveLocalMemory(memory);
      } else if (response) {
        await readMemoryApiResponse(response, "Your memory could not be saved.");
      }
    } else {
      saveLocalMemory(memory);
    }
    memoryForm.reset();
    updateMemoryPhotoOptions();
    memoryFormStatus.textContent = "Your memory has been added to the scrapbook.";
    memoryFormStatus.classList.add("is-success");
    await loadMemories();
  } catch (error) {
    memoryFormStatus.textContent = error.message || "Could not connect to PetHouse. Please try again.";
    memoryFormStatus.classList.add("is-error");
  } finally {
    submitButton.disabled = false;
  }
});

renderPetCards();
loadResources();
renderRoute();
window.addEventListener("hashchange", renderRoute);
window.addEventListener("popstate", renderRoute);