/* ======================================================
   TAILOR STUDIO – CLEAN & HUMANIZED JAVASCRIPT
   Handles:
   - Loading & saving designs
   - Rendering cards
   - Category filtering
   - Admin login / add / delete
   - Modal image viewer
====================================================== */

/* ------------------------------
   BASIC CONSTANTS
------------------------------ */
const PASSWORD = "kalai"; // Admin password
const STORAGE_KEY = "tailor-designs"; // LocalStorage key

// Fallback image if design has no image
const PLACEHOLDER_IMAGE =
  "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1200&q=80";

/* ------------------------------
   DEFAULT STARTUP DESIGNS
------------------------------ */
const defaultDesigns = [
  {
    id: crypto.randomUUID(),
    name: "Classic Silk",
    category: "normal",
    price: 1200,
    images: [
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1200&q=70"
    ],
    notes: "Standard blouse with clean lining and back hook closure."
  },

  {
    id: crypto.randomUUID(),
    name: "Lotus Handwork",
    category: "design",
    price: 2650,
    images: [
      "Images/design/WhatsApp Image 2025-11-27 at 16.32.45_13458625.jpg",
      "Images/design/WhatsApp Image 2025-11-27 at 16.31.14_bc21ce90.jpg"
    ],
    notes: "Raised hand embroidery with silk threads and mirror beads."
  },

  {
    id: crypto.randomUUID(),
    name: "Heritage Zardosi",
    category: "embroidering",
    price: 3400,
    images: [
      "Images/embroidering/WhatsApp Image 2025-11-27 at 16.32.16_d5065281.jpg"
    ],
    notes: "Full sleeve blouse with zari tubes and pearl finishing."
  }
].map(normalizeDesign);

/* ------------------------------
   DOM ELEMENTS
------------------------------ */
const catalogGrid = document.getElementById("catalog-grid");
const template = document.getElementById("card-template");
const totalCount = document.getElementById("total-count");
const totalValue = document.getElementById("total-value");
const menuButtons = document.querySelectorAll(".menu__btn");

// Admin section
const adminBadge = document.getElementById("admin-badge");
const loginForm = document.getElementById("login-form");
const passwordInput = document.getElementById("admin-password");
const loginBtn = document.getElementById("login-btn");
const logoutBtn = document.getElementById("logout-btn");
const designForm = document.getElementById("design-form");

// Modal
const modal = document.getElementById("image-modal");
const modalImage = document.getElementById("modal-image");
const modalTitle = document.getElementById("modal-title");
const modalClose = document.getElementById("modal-close");
const modalPrev = document.getElementById("modal-prev");
const modalNext = document.getElementById("modal-next");
const modalThumbs = document.getElementById("modal-thumbs");

/* ------------------------------
   STATE VARIABLES
------------------------------ */
let designs = loadDesigns(); // Array of all blouse designs
let activeCategory = "all"; // Current selected category
let isAdmin = false; // Admin mode state

let modalImages = []; // All images inside modal
let modalIndex = 0; // Current image index
let modalDesignName = ""; // For title inside modal

/* ======================================================
   INITIAL SETUP
====================================================== */
render();
setupMenu();
setupAdmin();
setupModal();

/* ======================================================
   LOAD & SAVE DESIGNS
====================================================== */
function loadDesigns() {
  const stored = localStorage.getItem(STORAGE_KEY);

  if (stored) {
    try {
      return JSON.parse(stored).map(normalizeDesign);
    } catch {
      console.warn("Error loading saved data. Resetting database.");
    }
  }

  // If no saved data found, store default set
  localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultDesigns));
  return structuredClone(defaultDesigns);
}

function saveDesigns() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(designs));
}

/* ======================================================
   RENDER CATALOG GRID
====================================================== */
function render() {
  catalogGrid.innerHTML = "";

  const filtered =
    activeCategory === "all"
      ? designs
      : designs.filter((d) => d.category === activeCategory);

  filtered.forEach((design) => {
    const card = template.content.cloneNode(true);

    const img = card.querySelector("img");
    const zoomBtn = card.querySelector(".card__zoom");
    const removeBtn = card.querySelector(".card__remove");
    const thumbsWrap = card.querySelector(".card__thumbs");

    // Fill card content
    img.src = design.images[0] || PLACEHOLDER_IMAGE;
    img.alt = design.name;

    card.querySelector(".card__category").textContent =
      prettyName(design.category);

    card.querySelector(".card__title").textContent = design.name;
    card.querySelector(".card__notes").textContent = design.notes;
    card.querySelector(".card__price").textContent =
      `₹${design.price.toLocaleString()}`;

    zoomBtn.addEventListener("click", () => openModal(design));

    // Add thumbnails
    if (design.images.length > 1) {
      thumbsWrap.classList.remove("hidden");
      design.images.slice(0, 4).forEach((src, i) => {
        const btn = document.createElement("button");
        const thumbImg = document.createElement("img");
        thumbImg.src = src;
        thumbImg.alt = `${design.name} preview ${i + 1}`;
        btn.appendChild(thumbImg);

        btn.addEventListener("click", () => openModal(design, i));
        thumbsWrap.appendChild(btn);
      });
    }

    // Admin delete button
    if (isAdmin) {
      removeBtn.classList.remove("hidden");
      removeBtn.addEventListener("click", () => removeDesign(design.id));
    }

    catalogGrid.appendChild(card);
  });

  // Update total count & value
  const totalPrice = designs.reduce((sum, d) => sum + Number(d.price || 0), 0);

  totalCount.textContent = `${designs.length} designs in studio`;
  totalValue.textContent = `₹${totalPrice.toLocaleString()} combined price`;
}

/* ======================================================
   CATEGORY MENU
====================================================== */
function setupMenu() {
  menuButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      menuButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      activeCategory = btn.dataset.category;
      render();
    });
  });

  menuButtons[0].classList.add("active");
}

/* ======================================================
   ADMIN LOGIN + ACTIONS
====================================================== */
function setupAdmin() {
  loginBtn.addEventListener("click", () => {
    if (passwordInput.value === PASSWORD) {
      toggleAdmin(true);
    } else {
      alert("Incorrect password.");
    }
  });

  logoutBtn.addEventListener("click", () => toggleAdmin(false));

  designForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const images = document
      .getElementById("design-images")
      .value.split(",")
      .map((url) => url.trim())
      .filter(Boolean);

    const newDesign = normalizeDesign({
      id: crypto.randomUUID(),
      name: document.getElementById("design-name").value.trim(),
      category: document.getElementById("design-category").value,
      price: Number(document.getElementById("design-price").value),
      images,
      notes: document.getElementById("design-notes").value.trim()
    });

    if (!newDesign.name || !newDesign.category || !images.length) {
      alert("All fields required. Add at least one image.");
      return;
    }

    designs.unshift(newDesign);
    saveDesigns();
    render();
    designForm.reset();
  });
}

function toggleAdmin(state) {
  isAdmin = state;

  loginForm.classList.toggle("hidden", state);
  adminBadge.classList.toggle("hidden", !state);
  designForm.classList.toggle("hidden", !state);

  if (!state) passwordInput.value = "";

  render();
}

function removeDesign(id) {
  if (!confirm("Remove this design?")) return;

  designs = designs.filter((d) => d.id !== id);
  saveDesigns();
  render();
}

/* ======================================================
   MODAL / IMAGE VIEWER
====================================================== */
function setupModal() {
  modalClose.addEventListener("click", closeModal);
  modalPrev.addEventListener("click", () => stepModal(-1));
  modalNext.addEventListener("click", () => stepModal(1));

  // Close on background click
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener("keydown", (e) => {
    if (modal.classList.contains("hidden")) return;

    if (e.key === "Escape") closeModal();
    if (e.key === "ArrowRight") stepModal(1);
    if (e.key === "ArrowLeft") stepModal(-1);
  });
}

function openModal(design, startIndex = 0) {
  modalDesignName = design.name;
  modalImages = design.images.length
    ? [...design.images]
    : [PLACEHOLDER_IMAGE];

  modalIndex = Math.max(0, Math.min(startIndex, modalImages.length - 1));

  updateModalImage();

  modal.classList.remove("hidden");
  document.body.classList.add("modal-open");
}

function stepModal(dir) {
  if (modalImages.length <= 1) return;

  modalIndex = (modalIndex + dir + modalImages.length) % modalImages.length;
  updateModalImage();
}

function updateModalImage() {
  modalImage.src = modalImages[modalIndex];
  modalTitle.textContent = `${modalDesignName} (${modalIndex + 1}/${modalImages.length})`;

  modalPrev.disabled = modalImages.length <= 1;
  modalNext.disabled = modalImages.length <= 1;

  renderModalThumbs();
}

function renderModalThumbs() {
  if (modalImages.length <= 1) {
    modalThumbs.classList.add("hidden");
    modalThumbs.innerHTML = "";
    return;
  }

  modalThumbs.classList.remove("hidden");
  modalThumbs.innerHTML = "";

  modalImages.forEach((src, index) => {
    const btn = document.createElement("button");
    btn.className =
      "modal__thumb" + (index === modalIndex ? " is-active" : "");

    const img = document.createElement("img");
    img.src = src;
    img.alt = `${modalDesignName} preview ${index + 1}`;

    btn.appendChild(img);
    btn.addEventListener("click", () => {
      modalIndex = index;
      updateModalImage();
    });

    modalThumbs.appendChild(btn);
  });
}

function closeModal() {
  modal.classList.add("hidden");
  modalThumbs.innerHTML = "";
  modalImage.src = "";
  document.body.classList.remove("modal-open");
}

/* ======================================================
   HELPERS
====================================================== */
function prettyName(cat) {
  return {
    normal: "Normal Blouse",
    design: "Design Blouse",
    embroidering: "Embroidering"
  }[cat];
}

function normalizeDesign(raw) {
  const images = Array.isArray(raw.images)
    ? raw.images
    : raw.image
    ? [raw.image]
    : [];

  const cleanImages = images
    .map((url) => (typeof url === "string" ? url.trim() : ""))
    .filter(Boolean);

  return {
    id: raw.id ?? crypto.randomUUID(),
    name: raw.name ?? "Untitled Design",
    category: raw.category ?? "normal",
    price: Number(raw.price) || 0,
    images: cleanImages.length ? cleanImages : [PLACEHOLDER_IMAGE],
    notes: raw.notes ?? ""
  };
}
