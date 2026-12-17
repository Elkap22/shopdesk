/**
 * Store – a tiny persistence layer on top of localStorage.
 * All business data lives in a single JSON object under one key.
 */
const Store = (() => {
  const KEY = "shopdesk.data.v1";

  const empty = () => ({
    settings: { businessName: "ShopDesk", currency: "$" },
    products: [],
    customers: [],
    sales: [],
    nextReceipt: 1001,
  });

  let data = load();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? { ...empty(), ...JSON.parse(raw) } : empty();
    } catch {
      return empty();
    }
  }

  function save() {
    localStorage.setItem(KEY, JSON.stringify(data));
  }

  const uid = () =>
    Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  /* ---------- Products ---------- */
  function upsertProduct(p) {
    const product = {
      id: p.id || uid(),
      name: p.name.trim(),
      sku: (p.sku || "").trim(),
      price: Number(p.price),
      stock: Math.max(0, parseInt(p.stock, 10) || 0),
      minStock: Math.max(0, parseInt(p.minStock, 10) || 5),
    };
    const i = data.products.findIndex((x) => x.id === product.id);
    if (i >= 0) data.products[i] = product;
    else data.products.push(product);
    save();
    return product;
  }

  function deleteProduct(id) {
    data.products = data.products.filter((p) => p.id !== id);
    save();
  }

  /* ---------- Customers ---------- */
  function upsertCustomer(c) {
    const customer = {
      id: c.id || uid(),
      name: c.name.trim(),
      phone: (c.phone || "").trim(),
      email: (c.email || "").trim(),
    };
    const i = data.customers.findIndex((x) => x.id === customer.id);
    if (i >= 0) data.customers[i] = customer;
    else data.customers.push(customer);
    save();
    return customer;
  }

  function deleteCustomer(id) {
    data.customers = data.customers.filter((c) => c.id !== id);
    save();
  }

  /* ---------- Sales ---------- */
  function recordSale({ customerId, productId, qty }) {
    const product = data.products.find((p) => p.id === productId);
    qty = parseInt(qty, 10);
    if (!product) throw new Error("Choose a product.");
    if (!(qty > 0)) throw new Error("Quantity must be at least 1.");
    if (qty > product.stock)
      throw new Error(`Only ${product.stock} of "${product.name}" in stock.`);

    product.stock -= qty;
    const customer = data.customers.find((c) => c.id === customerId);
    const sale = {
      id: uid(),
      receipt: data.nextReceipt++,
      date: new Date().toISOString(),
      customerId: customer ? customer.id : "",
      customerName: customer ? customer.name : "Walk-in",
      productId: product.id,
      productName: product.name,
      unitPrice: product.price,
      qty,
      total: Math.round(product.price * qty * 100) / 100,
    };
    data.sales.unshift(sale);
    save();
    return sale;
  }

  /** Voids a sale and puts the items back into stock. */
  function voidSale(id) {
    const sale = data.sales.find((s) => s.id === id);
    if (!sale) return;
    const product = data.products.find((p) => p.id === sale.productId);
    if (product) product.stock += sale.qty;
    data.sales = data.sales.filter((s) => s.id !== id);
    save();
  }

  /* ---------- Settings & backup ---------- */
  function updateSettings(s) {
    data.settings = { ...data.settings, ...s };
    save();
  }

  function exportJSON() {
    return JSON.stringify(data, null, 2);
  }

  function importJSON(text) {
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed.products) || !Array.isArray(parsed.sales))
      throw new Error("This file is not a ShopDesk backup.");
    data = { ...empty(), ...parsed };
    save();
  }

  function reset() {
    data = empty();
    save();
  }

  function loadDemo() {
    reset();
    [
      ["Arabica Coffee Beans 1kg", "COF-001", 18.5, 40, 10],
      ["Green Tea (50 bags)", "TEA-002", 6.75, 8, 10],
      ["Ceramic Mug", "MUG-003", 9.0, 25, 5],
      ["Reusable Cup", "CUP-004", 12.0, 3, 5],
      ["Chocolate Bar", "CHO-005", 2.5, 120, 20],
    ].forEach(([name, sku, price, stock, minStock]) =>
      upsertProduct({ name, sku, price, stock, minStock })
    );
    [
      ["Amina Juma", "+255 700 111 222", "amina@example.com"],
      ["Brian Otieno", "+254 711 333 444", "brian@example.com"],
      ["Grace Mwangi", "+254 722 555 666", ""],
    ].forEach(([name, phone, email]) => upsertCustomer({ name, phone, email }));
    const [p1, p2, p3, , p5] = data.products;
    const [c1, c2] = data.customers;
    recordSale({ customerId: c1.id, productId: p1.id, qty: 2 });
    recordSale({ customerId: c2.id, productId: p3.id, qty: 1 });
    recordSale({ customerId: "", productId: p5.id, qty: 6 });
    recordSale({ customerId: c1.id, productId: p2.id, qty: 1 });
  }

  return {
    get: () => data,
    upsertProduct, deleteProduct,
    upsertCustomer, deleteCustomer,
    recordSale, voidSale,
    updateSettings, exportJSON, importJSON, reset, loadDemo,
  };
})();
