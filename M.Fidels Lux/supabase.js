const config = window.MS_FIDELS_SUPABASE || {};
const supabaseClient =
  config.url && config.anonKey && window.supabase
    ? window.supabase.createClient(config.url, config.anonKey)
    : null;

const PRODUCT_KEY = "ms-fidels-products";
const ORDER_KEY = "ms-fidels-orders";

function localProducts() {
  try {
    const saved = JSON.parse(localStorage.getItem(PRODUCT_KEY));
    if (Array.isArray(saved)) return saved;
  } catch {
    // Use the built-in sample catalog.
  }
  return window.MS_FIDELS_SAMPLE_PRODUCTS || [];
}

function localOrders() {
  try {
    const saved = JSON.parse(localStorage.getItem(ORDER_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

async function getProducts() {
  if (!supabaseClient) return localProducts();
  const { data, error } = await supabaseClient
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

async function saveProduct(product) {
  if (!supabaseClient) {
    const products = localProducts();
    const next = product.id
      ? products.map((item) => (item.id === product.id ? product : item))
      : [...products, { ...product, id: Date.now() }];
    localStorage.setItem(PRODUCT_KEY, JSON.stringify(next));
    return product;
  }

  const payload = {
    name: product.name,
    category: product.category,
    price: Number(product.price),
    image: product.image,
    label: product.label || "",
    featured: Boolean(product.featured),
  };
  let query = supabaseClient.from("products");
  const result = product.id
    ? await query.update(payload).eq("id", product.id).select().single()
    : await query.insert(payload).select().single();
  if (result.error) throw result.error;
  return result.data;
}

async function uploadProductImage(file) {
  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  if (!file || !allowedTypes.includes(file.type)) {
    throw new Error("Choose a JPG, PNG, WebP, or GIF image.");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Image must be 5 MB or smaller.");
  }
  if (!supabaseClient) {
    throw new Error("Image uploads require Supabase. Paste an image URL in local mode.");
  }

  const extension = file.name.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${crypto.randomUUID()}.${extension}`;
  const { error } = await supabaseClient.storage
    .from("product-images")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;

  return supabaseClient.storage.from("product-images").getPublicUrl(path).data.publicUrl;
}

async function deleteProduct(id) {
  if (!supabaseClient) {
    const next = localProducts().filter((product) => product.id !== id);
    localStorage.setItem(PRODUCT_KEY, JSON.stringify(next));
    return;
  }
  const { error } = await supabaseClient.from("products").delete().eq("id", id);
  if (error) throw error;
}

async function createOrder(order) {
  if (!supabaseClient) {
    const saved = localOrders();
    const record = {
      id: `LOCAL-${Date.now()}`,
      customer_name: order.customerName,
      phone: order.phone,
      address: order.address,
      total: order.total,
      status: "new",
      created_at: new Date().toISOString(),
      order_items: order.items,
    };
    localStorage.setItem(ORDER_KEY, JSON.stringify([record, ...saved]));
    return record.id;
  }

  const { data, error } = await supabaseClient.rpc("submit_order", {
    p_customer_name: order.customerName,
    p_phone: order.phone,
    p_address: order.address,
    p_items: order.items.map((item) => ({ id: item.id, quantity: item.quantity })),
  });
  if (error) throw error;
  return data;
}

async function getOrders() {
  if (!supabaseClient) return localOrders();
  const { data, error } = await supabaseClient
    .from("orders")
    .select("*, order_items(*)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

async function updateOrderStatus(id, status) {
  if (!supabaseClient) {
    const saved = localOrders().map((order) =>
      order.id === id ? { ...order, status } : order,
    );
    localStorage.setItem(ORDER_KEY, JSON.stringify(saved));
    return;
  }
  const { error } = await supabaseClient
    .from("orders")
    .update({ status })
    .eq("id", id);
  if (error) throw error;
}

async function signIn(email, password) {
  if (!supabaseClient) throw new Error("Supabase is not configured.");
  const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

async function signOut() {
  if (!supabaseClient) return;
  const { error } = await supabaseClient.auth.signOut();
  if (error) throw error;
}

async function isAdmin() {
  if (!supabaseClient) return true;
  const {
    data: { session },
  } = await supabaseClient.auth.getSession();
  if (!session) return false;
  const { data, error } = await supabaseClient
    .from("admin_users")
    .select("user_id")
    .eq("user_id", session.user.id)
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

window.MsFidelsData = {
  isCloudConfigured: Boolean(supabaseClient),
  getProducts,
  saveProduct,
  uploadProductImage,
  deleteProduct,
  createOrder,
  getOrders,
  updateOrderStatus,
  signIn,
  signOut,
  isAdmin,
};
