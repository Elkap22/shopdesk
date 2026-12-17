/**
 * App – UI rendering and event handling.
 */
(() => {
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    })[c]);

  const money = (n) =>
    Store.get().settings.currency +
    Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const fmtDate = (iso) =>
    new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => (t.hidden = true), 2500);
  }

  /* ---------- Navigation ---------- */
  function show(view) {
    $$(".nav-link").forEach((b) => b.classList.toggle("active", b.dataset.view === view));
    $$(".view").forEach((v) => v.classList.toggle("active", v.id === `view-${view}`));
    location.hash = view;
    render();
  }
  $$(".nav-link").forEach((b) => b.addEventListener("click", () => show(b.dataset.view)));

  /* ---------- Rendering ---------- */
  function render() {
    const d = Store.get();
    $("#brand-name").textContent = d.settings.businessName;
    document.title = `${d.settings.businessName} – Small Business Manager`;
    renderDashboard(d);
    renderProducts(d);
    renderCustomers(d);
    renderSales(d);
    renderSettings(d);
  }

  function renderDashboard(d) {
    const revenue = d.sales.reduce((sum, s) => sum + s.total, 0);
    $("#stat-revenue").textContent = money(revenue);
    $("#stat-sales").textContent = d.sales.length;
    $("#stat-products").textContent = d.products.length;
    $("#stat-customers").textContent = d.customers.length;

    const low = d.products.filter((p) => p.stock <= p.minStock);
    $("#low-stock").innerHTML = low.length
      ? low.map((p) => `<li><span>${esc(p.name)}</span><span class="badge-low">${p.stock} left</span></li>`).join("")
      : `<li class="empty">All products are well stocked.</li>`;

    $("#recent-sales").innerHTML = d.sales.length
      ? d.sales.slice(0, 6).map((s) =>
          `<li><span>${esc(s.productName)} × ${s.qty} <span class="muted">· ${esc(s.customerName)}</span></span><span>${money(s.total)}</span></li>`
        ).join("")
      : `<li class="empty">No sales yet.</li>`;
  }

  function renderProducts(d) {
    const q = $("#product-search").value.trim().toLowerCase();
    const rows = d.products
      .filter((p) => !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name));
    $("#product-rows").innerHTML = rows.length
      ? rows.map((p) => `
        <tr>
          <td>${esc(p.name)}</td>
          <td>${esc(p.sku) || "—"}</td>
          <td class="num">${money(p.price)}</td>
          <td class="num ${p.stock <= p.minStock ? "badge-low" : ""}">${p.stock}</td>
          <td class="actions">
            <button class="btn small" data-edit-product="${p.id}">Edit</button>
            <button class="btn small danger" data-del-product="${p.id}">Delete</button>
          </td>
        </tr>`).join("")
      : `<tr><td colspan="5" class="empty">No products found.</td></tr>`;
  }

  function renderCustomers(d) {
    const q = $("#customer-search").value.trim().toLowerCase();
    const spent = {};
    d.sales.forEach((s) => { if (s.customerId) spent[s.customerId] = (spent[s.customerId] || 0) + s.total; });
    const rows = d.customers
      .filter((c) => !q || [c.name, c.phone, c.email].some((f) => f.toLowerCase().includes(q)))
      .sort((a, b) => a.name.localeCompare(b.name));
    $("#customer-rows").innerHTML = rows.length
      ? rows.map((c) => `
        <tr>
          <td>${esc(c.name)}</td>
          <td>${esc(c.phone) || "—"}</td>
          <td>${esc(c.email) || "—"}</td>
          <td class="num">${money(spent[c.id] || 0)}</td>
          <td class="actions">
            <button class="btn small" data-edit-customer="${c.id}">Edit</button>
            <button class="btn small danger" data-del-customer="${c.id}">Delete</button>
          </td>
        </tr>`).join("")
      : `<tr><td colspan="5" class="empty">No customers found.</td></tr>`;
  }

  function renderSales(d) {
    const form = $("#sale-form");
    const prevCustomer = form.customerId.value;
    const prevProduct = form.productId.value;

    form.customerId.innerHTML = `<option value="">Walk-in customer</option>` +
      d.customers.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("");
    const inStock = d.products.filter((p) => p.stock > 0);
    form.productId.innerHTML = inStock.length
      ? inStock.map((p) => `<option value="${p.id}">${esc(p.name)} (${money(p.price)}, ${p.stock} in stock)</option>`).join("")
      : `<option value="">No products in stock</option>`;

    form.customerId.value = d.customers.some((c) => c.id === prevCustomer) ? prevCustomer : "";
    if (inStock.some((p) => p.id === prevProduct)) form.productId.value = prevProduct;
    updateSalePreview();

    $("#sale-rows").innerHTML = d.sales.length
      ? d.sales.map((s) => `
        <tr>
          <td>${fmtDate(s.date)}</td>
          <td>#${s.receipt}</td>
          <td>${esc(s.customerName)}</td>
          <td>${esc(s.productName)}</td>
          <td class="num">${s.qty}</td>
          <td class="num">${money(s.total)}</td>
          <td class="actions">
            <button class="btn small" data-print-sale="${s.id}">Receipt</button>
            <button class="btn small danger" data-void-sale="${s.id}">Void</button>
          </td>
        </tr>`).join("")
      : `<tr><td colspan="7" class="empty">No sales recorded yet.</td></tr>`;
  }

  function renderSettings(d) {
    const f = $("#settings-form");
    if (document.activeElement && f.contains(document.activeElement)) return;
    f.businessName.value = d.settings.businessName;
    f.currency.value = d.settings.currency;
  }

  function updateSalePreview() {
    const f = $("#sale-form");
    const p = Store.get().products.find((x) => x.id === f.productId.value);
    const qty = parseInt(f.qty.value, 10) || 0;
    $("#sale-preview").textContent = `Total: ${money(p ? p.price * qty : 0)}`;
  }

  /* ---------- Forms ---------- */
  const formData = (form) => Object.fromEntries(new FormData(form).entries());

  function resetForm(form, cancelBtn) {
    form.reset();
    form.id.value = "";
    cancelBtn.hidden = true;
  }

  $("#product-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const isEdit = !!f.id.value;
    Store.upsertProduct(formData(f));
    resetForm(f, $("#product-cancel"));
    toast(isEdit ? "Product updated" : "Product added");
    render();
  });
  $("#product-cancel").addEventListener("click", () => resetForm($("#product-form"), $("#product-cancel")));

  $("#customer-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const isEdit = !!f.id.value;
    Store.upsertCustomer(formData(f));
    resetForm(f, $("#customer-cancel"));
    toast(isEdit ? "Customer updated" : "Customer added");
    render();
  });
  $("#customer-cancel").addEventListener("click", () => resetForm($("#customer-form"), $("#customer-cancel")));

  $("#sale-form").addEventListener("submit", (e) => {
    e.preventDefault();
    try {
      const sale = Store.recordSale(formData(e.target));
      e.target.qty.value = 1;
      toast(`Sale #${sale.receipt} recorded – ${money(sale.total)}`);
      render();
    } catch (err) {
      toast(err.message);
    }
  });
  $("#sale-form").addEventListener("input", updateSalePreview);

  $("#settings-form").addEventListener("submit", (e) => {
    e.preventDefault();
    Store.updateSettings(formData(e.target));
    e.target.querySelector("button").focus();
    toast("Settings saved");
    render();
  });

  $("#product-search").addEventListener("input", () => renderProducts(Store.get()));
  $("#customer-search").addEventListener("input", () => renderCustomers(Store.get()));

  /* ---------- Table actions (event delegation) ---------- */
  document.addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    const d = Store.get();
    const ds = t.dataset;

    if (ds.editProduct) {
      const p = d.products.find((x) => x.id === ds.editProduct);
      const f = $("#product-form");
      ["id", "name", "sku", "price", "stock", "minStock"].forEach((k) => (f[k].value = p[k]));
      $("#product-cancel").hidden = false;
      f.name.focus();
    } else if (ds.delProduct) {
      const p = d.products.find((x) => x.id === ds.delProduct);
      if (confirm(`Delete "${p.name}"? Past sales keep their record.`)) {
        Store.deleteProduct(p.id);
        toast("Product deleted");
        render();
      }
    } else if (ds.editCustomer) {
      const c = d.customers.find((x) => x.id === ds.editCustomer);
      const f = $("#customer-form");
      ["id", "name", "phone", "email"].forEach((k) => (f[k].value = c[k]));
      $("#customer-cancel").hidden = false;
      f.name.focus();
    } else if (ds.delCustomer) {
      const c = d.customers.find((x) => x.id === ds.delCustomer);
      if (confirm(`Delete customer "${c.name}"?`)) {
        Store.deleteCustomer(c.id);
        toast("Customer deleted");
        render();
      }
    } else if (ds.voidSale) {
      const s = d.sales.find((x) => x.id === ds.voidSale);
      if (confirm(`Void sale #${s.receipt}? Items will be returned to stock.`)) {
        Store.voidSale(s.id);
        toast(`Sale #${s.receipt} voided`);
        render();
      }
    } else if (ds.printSale) {
      printReceipt(d.sales.find((x) => x.id === ds.printSale));
    }
  });

  /* ---------- Receipt ---------- */
  function printReceipt(s) {
    let r = $("#receipt");
    if (!r) {
      r = document.createElement("div");
      r.id = "receipt";
      document.body.appendChild(r);
    }
    const { businessName } = Store.get().settings;
    r.innerHTML = `
      <h2>${esc(businessName)}</h2>
      <p>Receipt #${s.receipt}<br>${fmtDate(s.date)}<br>Customer: ${esc(s.customerName)}</p>
      <hr>
      <p>${esc(s.productName)}<br>${s.qty} × ${money(s.unitPrice)}</p>
      <hr>
      <p><strong>TOTAL: ${money(s.total)}</strong></p>
      <p>Thank you for your business!</p>`;
    window.print();
  }

  /* ---------- Backup ---------- */
  $("#export-btn").addEventListener("click", () => {
    const blob = new Blob([Store.exportJSON()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `shopdesk-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  $("#import-file").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      Store.importJSON(await file.text());
      toast("Backup restored");
      render();
    } catch (err) {
      toast(err.message || "Could not read that file.");
    }
    e.target.value = "";
  });

  $("#demo-btn").addEventListener("click", () => {
    if (confirm("Replace all current data with demo data?")) {
      Store.loadDemo();
      toast("Demo data loaded");
      render();
    }
  });

  $("#reset-btn").addEventListener("click", () => {
    if (confirm("Delete ALL products, customers and sales? This cannot be undone.")) {
      Store.reset();
      toast("All data deleted");
      render();
    }
  });

  /* ---------- Start ---------- */
  const start = location.hash.slice(1);
  if ($(`#view-${start}`)) show(start);
  else render();
})();
