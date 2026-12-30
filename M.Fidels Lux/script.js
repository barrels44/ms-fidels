const WHATSAPP_NUMBER = "2347085253198";

const sampleProducts = window.MS_FIDELS_SAMPLE_PRODUCTS;

let products = [];

const state = {
  category: "All",
  search: "",
  sort: "featured",
  cart: loadCart(),
};

const productGrid = document.querySelector("#product-grid");
const featuredGrid = document.querySelector("#featured-grid");
const categoryFilters = document.querySelector("#category-filters");
const searchInput = document.querySelector("#search-input");
const sortSelect = document.querySelector("#sort-select");
const resultsCount = document.querySelector("#results-count");
const emptyState = document.querySelector("#empty-state");
const cartDrawer = document.querySelector("#cart-drawer");
const cartOverlay = document.querySelector("#cart-overlay");
const cartItems = document.querySelector("#cart-items");
const cartEmpty = document.querySelector("#cart-empty");
const cartFooter = document.querySelector("#cart-footer");
const cartCount = document.querySelector("#cart-count");
const cartTotal = document.querySelector("#cart-total");
const toast = document.querySelector("#toast");

function formatCurrency(value) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(value);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

function productCard(product) {
  return `
    <article class="product-card">
      <div class="product-image">
        <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy" />
        ${product.label ? `<span class="product-label">${escapeHtml(product.label)}</span>` : ""}
        <button class="quick-add" data-add="${product.id}" type="button">Add to bag</button>
      </div>
      <div class="product-info">
        <p class="product-category">${escapeHtml(product.category)}</p>
        <div class="product-name-row">
          <h3>${escapeHtml(product.name)}</h3>
          <strong>${formatCurrency(product.price)}</strong>
        </div>
      </div>
    </article>
  `;
}

function renderFeatured() {
  featuredGrid.innerHTML = products
    .filter((product) => product.featured)
    .slice(0, 3)
    .map(productCard)
    .join("");
}

function renderFilters() {
  const categories = ["All", ...new Set(products.map((product) => product.category))];
  categoryFilters.innerHTML = categories
    .map(
      (category) => `
        <button
          type="button"
          class="filter-button ${state.category === category ? "active" : ""}"
          data-category="${escapeHtml(category)}"
        >
          ${escapeHtml(category)}
        </button>
      `,
    )
    .join("");
}

function filteredProducts() {
  const query = state.search.trim().toLowerCase();
  let result = products.filter((product) => {
    const matchesCategory = state.category === "All" || product.category === state.category;
    const matchesSearch =
      !query ||
      product.name.toLowerCase().includes(query) ||
      product.category.toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });

  if (state.sort === "low") result = [...result].sort((a, b) => a.price - b.price);
  if (state.sort === "high") result = [...result].sort((a, b) => b.price - a.price);
  if (state.sort === "newest") {
    result = [...result].sort((a, b) => Number(Boolean(b.label === "New")) - Number(Boolean(a.label === "New")));
  }

  return result;
}

function renderProducts() {
  const result = filteredProducts();
  productGrid.innerHTML = result.map(productCard).join("");
  productGrid.hidden = result.length === 0;
  emptyState.hidden = result.length !== 0;
  resultsCount.textContent =
    result.length === products.length
      ? `Showing all ${products.length} pieces`
      : `Showing ${result.length} ${result.length === 1 ? "piece" : "pieces"}`;
}

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem("ms-fidels-cart"));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveCart() {
  localStorage.setItem("ms-fidels-cart", JSON.stringify(state.cart));
}

function addToCart(id) {
  const existing = state.cart.find((item) => item.id === id);
  if (existing) {
    existing.quantity += 1;
  } else {
    state.cart.push({ id, quantity: 1 });
  }
  saveCart();
  renderCart();
  showToast("Added to your shopping bag");
}

function updateQuantity(id, change) {
  const item = state.cart.find((cartItem) => cartItem.id === id);
  if (!item) return;
  item.quantity += change;
  if (item.quantity <= 0) {
    state.cart = state.cart.filter((cartItem) => cartItem.id !== id);
  }
  saveCart();
  renderCart();
}

function removeFromCart(id) {
  state.cart = state.cart.filter((item) => item.id !== id);
  saveCart();
  renderCart();
}

function cartDetails() {
  return state.cart
    .map((item) => {
      const product = products.find((entry) => entry.id === item.id);
      return product ? { ...product, quantity: item.quantity } : null;
    })
    .filter(Boolean);
}

function renderCart() {
  const details = cartDetails();
  const count = details.reduce((total, item) => total + item.quantity, 0);
  const total = details.reduce((sum, item) => sum + item.price * item.quantity, 0);

  cartCount.textContent = count;
  cartTotal.textContent = formatCurrency(total);
  cartEmpty.hidden = details.length > 0;
  cartFooter.hidden = details.length === 0;

  cartItems.innerHTML = details
    .map(
      (item) => `
        <article class="cart-item">
          <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" />
          <div>
            <h3>${escapeHtml(item.name)}</h3>
            <p>${escapeHtml(item.category)}</p>
            <strong>${formatCurrency(item.price)}</strong>
            <div class="quantity-control" aria-label="Quantity for ${escapeHtml(item.name)}">
              <button type="button" data-decrease="${item.id}" aria-label="Decrease quantity">−</button>
              <span>${item.quantity}</span>
              <button type="button" data-increase="${item.id}" aria-label="Increase quantity">+</button>
            </div>
          </div>
          <button class="remove-item" data-remove="${item.id}" aria-label="Remove ${escapeHtml(item.name)}" type="button">×</button>
        </article>
      `,
    )
    .join("");
}

function openCart() {
  cartDrawer.classList.add("open");
  cartOverlay.classList.add("open");
  cartDrawer.setAttribute("aria-hidden", "false");
  document.body.classList.add("cart-open");
}

function closeCart() {
  cartDrawer.classList.remove("open");
  cartOverlay.classList.remove("open");
  cartDrawer.setAttribute("aria-hidden", "true");
  document.body.classList.remove("cart-open");
}

function requestWhatsAppQuote() {
  const details = cartDetails();
  if (!details.length) return;

  const lines = details.map(
    (item) =>
      `• ${item.name} (${item.category}) × ${item.quantity} — ${formatCurrency(item.price * item.quantity)}`,
  );
  const total = details.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const message = [
    "Hello Ms Fidels Luxury! I would like to request a quote for:",
    "",
    ...lines,
    "",
    `Estimated total: ${formatCurrency(total)}`,
    "",
    "Please confirm availability, sizes, colours, and delivery details.",
  ].join("\n");

  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, "_blank", "noopener");
}

function openOrderModal() {
  if (!cartDetails().length) return;
  document.querySelector("#order-modal").classList.add("open");
  document.querySelector("#order-backdrop").classList.add("open");
  setTimeout(() => document.querySelector("#order-name").focus(), 50);
}

function closeOrderModal() {
  document.querySelector("#order-modal").classList.remove("open");
  document.querySelector("#order-backdrop").classList.remove("open");
}

async function submitOrder(event) {
  event.preventDefault();
  const details = cartDetails();
  if (!details.length) return;

  const customerName = document.querySelector("#order-name").value.trim();
  const phone = document.querySelector("#order-phone").value.trim();
  const address = document.querySelector("#order-address").value.trim();
  const total = details.reduce((sum, item) => sum + item.price * item.quantity, 0);

  if (!window.MsFidelsData.isCloudConfigured) {
    const lines = details.map(
      (item) => `• ${item.name} × ${item.quantity} — ${formatCurrency(item.price * item.quantity)}`,
    );
    const message = [
      "Hello Ms Fidels Luxury! I would like to place this order:",
      "",
      ...lines,
      "",
      `Estimated total: ${formatCurrency(total)}`,
      `Name: ${customerName}`,
      `Phone: ${phone}`,
      `Delivery address: ${address}`,
      "",
      "Please confirm availability, delivery fee, and payment details.",
    ].join("\n");
    const link = document.createElement("a");
    link.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    link.remove();
    closeOrderModal();
    closeCart();
    showToast("WhatsApp order draft opened — send it to confirm your order.");
    return;
  }

  const submitButton = document.querySelector("#order-submit");
  submitButton.disabled = true;
  submitButton.textContent = "Submitting…";

  try {
    await window.MsFidelsData.createOrder({
      customerName,
      phone,
      address,
      total,
      items: details.map((item) => ({
        id: item.id,
        name: item.name,
        category: item.category,
        price: item.price,
        quantity: item.quantity,
      })),
    });
    state.cart = [];
    saveCart();
    renderCart();
    closeOrderModal();
    closeCart();
    document.querySelector("#order-form").reset();
    showToast("Order submitted — the admin will contact you");
  } catch (error) {
    console.error(error);
    showToast("Could not submit the order. Please try WhatsApp.");
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Submit order";
  }
}

let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
}

document.addEventListener("click", (event) => {
  const addButton = event.target.closest("[data-add]");
  const categoryButton = event.target.closest("[data-category]");
  const increaseButton = event.target.closest("[data-increase]");
  const decreaseButton = event.target.closest("[data-decrease]");
  const removeButton = event.target.closest("[data-remove]");

  if (addButton) addToCart(Number(addButton.dataset.add));
  if (categoryButton) {
    state.category = categoryButton.dataset.category;
    renderFilters();
    renderProducts();
  }
  if (increaseButton) updateQuantity(Number(increaseButton.dataset.increase), 1);
  if (decreaseButton) updateQuantity(Number(decreaseButton.dataset.decrease), -1);
  if (removeButton) removeFromCart(Number(removeButton.dataset.remove));
});

searchInput.addEventListener("input", () => {
  state.search = searchInput.value;
  renderProducts();
});

sortSelect.addEventListener("change", () => {
  state.sort = sortSelect.value;
  renderProducts();
});

document.querySelector("#clear-filters").addEventListener("click", () => {
  state.category = "All";
  state.search = "";
  searchInput.value = "";
  renderFilters();
  renderProducts();
});

document.querySelector("#cart-open").addEventListener("click", openCart);
document.querySelector("#cart-close").addEventListener("click", closeCart);
document.querySelector("#continue-shopping").addEventListener("click", closeCart);
cartOverlay.addEventListener("click", closeCart);
document.querySelector("#whatsapp-order").addEventListener("click", requestWhatsAppQuote);
document.querySelector("#place-order").addEventListener("click", openOrderModal);
document.querySelector("#order-close").addEventListener("click", closeOrderModal);
document.querySelector("#order-backdrop").addEventListener("click", closeOrderModal);
document.querySelector("#order-form").addEventListener("submit", submitOrder);

document.querySelector("#whatsapp-float").addEventListener("click", () => {
  window.open(`https://wa.me/${WHATSAPP_NUMBER}`, "_blank", "noopener");
});

document.querySelector("#search-toggle").addEventListener("click", () => {
  document.querySelector("#shop").scrollIntoView({ behavior: "smooth" });
  setTimeout(() => searchInput.focus(), 500);
});

document.querySelector("#menu-toggle").addEventListener("click", () => {
  document.querySelector("#mobile-nav").classList.toggle("open");
});

document.querySelectorAll("#mobile-nav a").forEach((link) => {
  link.addEventListener("click", () => document.querySelector("#mobile-nav").classList.remove("open"));
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeCart();
});

async function initializeCatalog() {
  try {
    products = await window.MsFidelsData.getProducts();
  } catch (error) {
    console.error(error);
    products = sampleProducts;
    showToast("Live catalog unavailable — showing sample products");
  }
  renderFeatured();
  renderFilters();
  renderProducts();
  renderCart();
  if (!window.MsFidelsData.isCloudConfigured) {
    document.querySelector("#order-submit").textContent = "Continue to WhatsApp";
    document.querySelector(".order-note").textContent =
      "Online order storage is not connected yet. Continue to WhatsApp and send the prefilled order to the admin.";
  }
}

initializeCatalog();
