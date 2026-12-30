const data = window.MsFidelsData;
const table = document.querySelector("#product-table");
const empty = document.querySelector("#admin-empty");
const modal = document.querySelector("#product-modal");
const backdrop = document.querySelector("#modal-backdrop");
const form = document.querySelector("#product-form");
const search = document.querySelector("#admin-search");
const toast = document.querySelector("#admin-toast");
const loginScreen = document.querySelector("#login-screen");
const adminApp = document.querySelector("#admin-app");
let products = [];
let orders = [];
let toastTimer;
let refreshTimer = null;
let hasLoadedOrders = false;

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

function formatCurrency(value) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(Number(value));
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
}

function renderProducts() {
  const query = search.value.trim().toLowerCase();
  const visible = products.filter(
    (product) =>
      !query ||
      product.name.toLowerCase().includes(query) ||
      product.category.toLowerCase().includes(query),
  );

  table.innerHTML = visible
    .map(
      (product) => `
        <tr>
          <td>
            <div class="product-cell">
              <img src="${escapeHtml(product.image)}" alt="" />
              <div>
                <strong>${escapeHtml(product.name)}</strong>
                <span>ID ${escapeHtml(product.id)}</span>
              </div>
            </div>
          </td>
          <td>${escapeHtml(product.category)}</td>
          <td>${formatCurrency(product.price)}</td>
          <td>${product.label ? `<span class="badge">${escapeHtml(product.label)}</span>` : "—"}</td>
          <td>
            <button class="action-button" data-edit="${product.id}" type="button">Edit</button>
            <button class="action-button delete" data-delete="${product.id}" type="button">Delete</button>
          </td>
        </tr>
      `,
    )
    .join("");

  empty.hidden = visible.length > 0;
  document.querySelector("#total-products").textContent = products.length;
  document.querySelector("#total-categories").textContent = new Set(
    products.map((product) => product.category),
  ).size;
  document.querySelector("#catalog-value").textContent = formatCurrency(
    products.reduce((sum, product) => sum + Number(product.price), 0),
  );
}

function renderOrders() {
  const list = document.querySelector("#orders-list");
  const noOrders = document.querySelector("#orders-empty");
  noOrders.hidden = orders.length > 0;
  list.innerHTML = orders
    .map((order) => {
      const items = order.order_items || [];
      return `
        <article class="order-card">
          <div>
            <h3>${escapeHtml(order.customer_name)}</h3>
            <p class="order-meta">
              <a href="https://wa.me/${String(order.phone).replace(/\D/g, "")}" target="_blank" rel="noreferrer">
                WhatsApp ${escapeHtml(order.phone)}
              </a>
              • ${escapeHtml(order.address)}
            </p>
            <ul class="order-items">
              ${items
                .map(
                  (item) =>
                    `<li>${escapeHtml(item.name)} × ${escapeHtml(item.quantity)} — ${formatCurrency(item.price * item.quantity)}</li>`,
                )
                .join("")}
            </ul>
            <strong>${formatCurrency(order.total)}</strong>
            <select class="order-status" data-order-status="${escapeHtml(order.id)}" aria-label="Order status">
              ${["new", "confirmed", "completed", "cancelled"]
                .map(
                  (status) =>
                    `<option value="${status}" ${order.status === status ? "selected" : ""}>${escapeHtml(status)}</option>`,
                )
                .join("")}
            </select>
          </div>
          <span class="order-date">${formatDate(order.created_at)}</span>
        </article>
      `;
    })
    .join("");
}

async function loadData() {
  try {
    const [nextProducts, nextOrders] = await Promise.all([data.getProducts(), data.getOrders()]);
    if (
      hasLoadedOrders &&
      nextOrders.some((order) => !orders.some((previous) => previous.id === order.id))
    ) {
      showToast("New customer order received");
    }
    products = nextProducts;
    orders = nextOrders;
    hasLoadedOrders = true;
    renderProducts();
    renderOrders();
  } catch (error) {
    console.error(error);
    showToast("Could not load the latest data");
  }
}

function openModal(product) {
  document.querySelector("#modal-title").textContent = product ? "Edit product" : "Add product";
  document.querySelector("#product-id").value = product?.id || "";
  document.querySelector("#product-name").value = product?.name || "";
  document.querySelector("#product-category").value = product?.category || "Dresses";
  document.querySelector("#product-price").value = product?.price || "";
  document.querySelector("#product-image").value = product?.image || "";
  document.querySelector("#product-image-file").value = "";
  document.querySelector("#product-label").value = product?.label || "";
  document.querySelector("#product-featured").checked = Boolean(product?.featured);
  modal.classList.add("open");
  backdrop.classList.add("open");
  setTimeout(() => document.querySelector("#product-name").focus(), 50);
}

function closeModal() {
  modal.classList.remove("open");
  backdrop.classList.remove("open");
  form.reset();
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitButton = form.querySelector('[type="submit"]');
  submitButton.disabled = true;
  const id = document.querySelector("#product-id").value;
  const product = {
    id: id ? Number(id) : null,
    name: document.querySelector("#product-name").value.trim(),
    category: document.querySelector("#product-category").value,
    price: Number(document.querySelector("#product-price").value),
    image: document.querySelector("#product-image").value.trim(),
    label: document.querySelector("#product-label").value.trim(),
    featured: document.querySelector("#product-featured").checked,
  };

  try {
    const imageFile = document.querySelector("#product-image-file").files[0];
    if (imageFile) product.image = await data.uploadProductImage(imageFile);
    if (!product.image) throw new Error("Add an image URL or upload a product photo.");
    await data.saveProduct(product);
    await loadData();
    closeModal();
    showToast(id ? "Product updated" : "Product added");
  } catch (error) {
    console.error(error);
    showToast(error.message || "Could not save the product");
  } finally {
    submitButton.disabled = false;
  }
});

document.addEventListener("click", async (event) => {
  const edit = event.target.closest("[data-edit]");
  const remove = event.target.closest("[data-delete]");
  if (edit) {
    openModal(products.find((product) => product.id === Number(edit.dataset.edit)));
  }
  if (remove) {
    const product = products.find((entry) => entry.id === Number(remove.dataset.delete));
    if (product && window.confirm(`Delete "${product.name}" from the catalog?`)) {
      try {
        await data.deleteProduct(Number(remove.dataset.delete));
        await loadData();
        showToast("Product deleted");
      } catch (error) {
        console.error(error);
        showToast("Could not delete the product");
      }
    }
  }
});

document.addEventListener("change", async (event) => {
  const statusSelect = event.target.closest("[data-order-status]");
  if (!statusSelect) return;
  try {
    await data.updateOrderStatus(statusSelect.dataset.orderStatus, statusSelect.value);
    showToast("Order status updated");
  } catch (error) {
    console.error(error);
    showToast("Could not update the order");
  }
});

document.querySelector("#add-product").addEventListener("click", () => openModal());
document.querySelector("#modal-close").addEventListener("click", closeModal);
document.querySelector("#modal-cancel").addEventListener("click", closeModal);
backdrop.addEventListener("click", closeModal);
search.addEventListener("input", renderProducts);
document.querySelector("#refresh-orders").addEventListener("click", loadData);

document.querySelector("#export-catalog").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(products, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "ms-fidels-catalog.json";
  link.click();
  URL.revokeObjectURL(url);
  showToast("Catalog exported");
});

document.querySelector("#reset-catalog").addEventListener("click", () => {
  if (data.isCloudConfigured) {
    showToast("Restore is unavailable in cloud mode");
    return;
  }
  if (window.confirm("Restore the built-in sample catalog?")) {
    localStorage.setItem(
      "ms-fidels-products",
      JSON.stringify(window.MS_FIDELS_SAMPLE_PRODUCTS),
    );
    loadData();
    showToast("Sample catalog restored");
  }
});

function showAdminApp() {
  loginScreen.hidden = true;
  adminApp.hidden = false;
  document.body.classList.remove("login-active");
  document.querySelector("#mode-note").textContent = data.isCloudConfigured
    ? "Cloud mode is active. Products and orders are stored in Supabase."
    : "Local preview is active. Product edits stay in this browser; customer orders go to WhatsApp. Configure Supabase to list orders here.";
  document.querySelector("#reset-catalog").hidden = data.isCloudConfigured;
  document.querySelector("#sign-out").hidden = !data.isCloudConfigured;
  if (data.isCloudConfigured && !refreshTimer) {
    refreshTimer = window.setInterval(loadData, 30000);
  }
  loadData();
}

document.querySelector("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = document.querySelector("#login-submit");
  const errorElement = document.querySelector("#login-error");
  button.disabled = true;
  button.textContent = "Signing in…";
  errorElement.textContent = "";

  try {
    await data.signIn(
      document.querySelector("#login-email").value.trim(),
      document.querySelector("#login-password").value,
    );
    if (!(await data.isAdmin())) {
      await data.signOut();
      throw new Error("This account is not an approved admin.");
    }
    showAdminApp();
  } catch (error) {
    errorElement.textContent = error.message || "Could not sign in.";
  } finally {
    button.disabled = false;
    button.textContent = "Sign in";
  }
});

document.querySelector("#sign-out").addEventListener("click", async () => {
  if (refreshTimer) {
    window.clearInterval(refreshTimer);
    refreshTimer = null;
  }
  await data.signOut();
  adminApp.hidden = true;
  loginScreen.hidden = false;
  document.body.classList.add("login-active");
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeModal();
});

async function initialize() {
  if (!data.isCloudConfigured) {
    showAdminApp();
    return;
  }

  loginScreen.hidden = false;
  document.body.classList.add("login-active");
  try {
    if (await data.isAdmin()) showAdminApp();
  } catch (error) {
    console.error(error);
  }
}

initialize();
