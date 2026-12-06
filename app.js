const API_URL = "http://localhost:3001/api";
const TOKEN_KEY = "foodadmin_token";

function getAuthOptions() {
  const token = sessionStorage.getItem(TOKEN_KEY);
  return {
    headers: {
      Authorization: `Bearer ${token}`
    }
  };
}

const elements = {
  loginForm: document.querySelector("#login-form"),
  clientForm: document.querySelector("#client-form"),
  loginCard: document.querySelector("#login-card"),
  logoutButton: document.querySelector("#logout-button"),
  sessionLabel: document.querySelector("#session-label"),
  sideMenu: document.querySelector("#side-menu"),
  pageTitle: document.querySelector("#page-title"),
  pageSubtitle: document.querySelector("#page-subtitle"),
  workspace: document.querySelector("#workspace"),
  loading: document.querySelector("#loading"),
  notice: document.querySelector("#notice"),
  dialog: document.querySelector("#record-dialog"),
  recordForm: document.querySelector("#record-form"),
  dialogTitle: document.querySelector("#dialog-title"),
  dialogFields: document.querySelector("#dialog-fields"),
  saveButton: document.querySelector("#save-button"),
  categoriesBody: document.querySelector("#categories-body"),
  countriesBody: document.querySelector("#countries-body"),
  productsBody: document.querySelector("#products-body"),
  categoriesEmpty: document.querySelector("#categories-empty"),
  countriesEmpty: document.querySelector("#countries-empty"),
  productsEmpty: document.querySelector("#products-empty"),
  countryLookup: document.querySelector("#country-lookup"),
  categoryLookup: document.querySelector("#category-lookup")
};

let activeNoticeTimer;
let editingRecord = null;
let categories = [];
let countries = [];
let products = [];

function showLoading(isLoading) {
  elements.loading.hidden = !isLoading;
}

function notify(message, type = "success") {
  window.clearTimeout(activeNoticeTimer);
  elements.notice.textContent = message;
  elements.notice.classList.toggle("error", type === "error");
  elements.notice.hidden = false;
  activeNoticeTimer = window.setTimeout(() => {
    elements.notice.hidden = true;
  }, 5000);
}

function getErrorMessage(error) {
  if (error.response) {
    const message = error.response.data && error.response.data.message;
    return message || `La API respondió con el error ${error.response.status}.`;
  }
  if (error.request) {
    return "No se pudo conectar con la API. Comprueba que esté iniciada y revisa la URL.";
  }
  return error.message || "Ocurrió un error inesperado.";
}

function setSession(user) {
  elements.loginCard.hidden = true;
  elements.workspace.hidden = false;
  elements.sideMenu.hidden = false;
  elements.logoutButton.hidden = false;
  elements.sessionLabel.textContent = user && user.name
    ? `Sesión: ${user.name}`
    : "Administrador";
  elements.pageTitle.textContent = "Dashboard";
  elements.pageSubtitle.textContent = "Resumen general de FoodAdmin";
}

function clearSession() {
  sessionStorage.removeItem(TOKEN_KEY);
  elements.loginCard.hidden = false;
  elements.workspace.hidden = true;
  elements.sideMenu.hidden = true;
  elements.logoutButton.hidden = true;
  elements.sessionLabel.textContent = "No has iniciado sesión";
  elements.pageTitle.textContent = "Iniciar sesión";
  elements.pageSubtitle.textContent = "Accede al panel administrativo de FoodAdmin";
}

async function login(email, password) {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || `No se pudo iniciar sesión (${response.status}).`);
  }
  const token = result.data && result.data.token;
  if (!token) {
    throw new Error("La respuesta de la API no incluyó un token.");
  }

  sessionStorage.setItem(TOKEN_KEY, token);
  return result.data.user;
}

async function fetchLookup(path) {
  const response = await fetch(`${API_URL}${path}`);
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.message || `Error HTTP ${response.status}`);
  }
  return result.data;
}

function fillSelect(select, records, emptyLabel) {
  select.replaceChildren();
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = emptyLabel;
  select.append(placeholder);

  records.forEach((record) => {
    const option = document.createElement("option");
    option.value = record._id;
    option.textContent = record.name;
    select.append(option);
  });
}

async function loadLookupLists() {
  try {
    const [countryData, categoryData] = await Promise.all([
      fetchLookup("/countries"),
      fetchLookup("/categories")
    ]);
    countries = countryData;
    categories = categoryData;
    fillSelect(elements.countryLookup, countries, "Selecciona un país");
    fillSelect(elements.categoryLookup, categories, "Selecciona una categoría");
  } catch (error) {
    fillSelect(elements.countryLookup, [], "No se pudieron cargar países");
    fillSelect(elements.categoryLookup, [], "No se pudieron cargar categorías");
    throw error;
  }
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[character]);
}

function renderCategories() {
  elements.categoriesBody.innerHTML = categories.map((category) => `
    <tr>
      <td><strong>${escapeHtml(category.name)}</strong></td>
      <td>${escapeHtml(category.description || "—")}</td>
      <td><div class="actions">
        <button class="button button-quiet" data-action="view" data-kind="category" data-id="${escapeHtml(category._id)}" type="button">Ver</button>
        <button class="button button-quiet" data-action="edit" data-kind="category" data-id="${escapeHtml(category._id)}" type="button">Editar</button>
        <button class="button button-danger" data-action="delete" data-kind="category" data-id="${escapeHtml(category._id)}" type="button">Eliminar</button>
      </div></td>
    </tr>
  `).join("");
  elements.categoriesEmpty.hidden = categories.length !== 0;
}

function renderCountries() {
  elements.countriesBody.innerHTML = countries.map((country) => `
    <tr>
      <td><strong>${escapeHtml(country.name)}</strong></td>
      <td>${escapeHtml(country.code)}</td>
      <td>${escapeHtml(country.flag || "—")}</td>
      <td><div class="actions">
        <button class="button button-quiet" data-action="view" data-kind="country" data-id="${escapeHtml(country._id)}" type="button">Ver</button>
        <button class="button button-quiet" data-action="edit" data-kind="country" data-id="${escapeHtml(country._id)}" type="button">Editar</button>
        <button class="button button-danger" data-action="delete" data-kind="country" data-id="${escapeHtml(country._id)}" type="button">Eliminar</button>
      </div></td>
    </tr>
  `).join("");
  elements.countriesEmpty.hidden = countries.length !== 0;
}

function renderProducts() {
  elements.productsBody.innerHTML = products.map((product) => `
    <tr>
      <td><strong>${escapeHtml(product.name)}</strong></td>
      <td>$ ${Number(product.price).toLocaleString("es-CO")}</td>
      <td>${escapeHtml(product.country && product.country.name ? product.country.name : "—")}</td>
      <td>${escapeHtml(product.category && product.category.name ? product.category.name : "—")}</td>
      <td>${product.available === false ? "No" : "Sí"}</td>
      <td><div class="actions">
        <button class="button button-quiet" data-action="view" data-kind="product" data-id="${escapeHtml(product._id)}" type="button">Ver</button>
        <button class="button button-quiet" data-action="edit" data-kind="product" data-id="${escapeHtml(product._id)}" type="button">Editar</button>
        <button class="button button-danger" data-action="delete" data-kind="product" data-id="${escapeHtml(product._id)}" type="button">Eliminar</button>
      </div></td>
    </tr>
  `).join("");
  elements.productsEmpty.hidden = products.length !== 0;
}

async function loadRecords() {
  showLoading(true);
  try {
    const [categoryResponse, countryResponse, productResponse] = await Promise.all([
      axios.get(`${API_URL}/categories`, getAuthOptions()),
      axios.get(`${API_URL}/countries`, getAuthOptions()),
      axios.get(`${API_URL}/products`, getAuthOptions())
    ]);
    categories = categoryResponse.data.data;
    countries = countryResponse.data.data;
    products = productResponse.data.data;
    document.querySelector("#category-count").textContent = categories.length;
    document.querySelector("#country-count").textContent = countries.length;
    document.querySelector("#product-count").textContent = products.length;
    renderCategories();
    renderCountries();
    renderProducts();
    fillSelect(elements.countryLookup, countries, "Selecciona un país");
    fillSelect(elements.categoryLookup, categories, "Selecciona una categoría");
  } catch (error) {
    notify(getErrorMessage(error), "error");
  } finally {
    showLoading(false);
  }
}

function fieldMarkup(label, name, value, options = {}) {
  const required = options.required ? "required" : "";
  const placeholder = options.placeholder ? `placeholder="${escapeHtml(options.placeholder)}"` : "";
  const maxLength = options.maxLength ? `maxlength="${options.maxLength}"` : "";
  const min = options.min !== undefined ? `min="${options.min}"` : "";
  const step = options.step ? `step="${options.step}"` : "";
  const type = options.type || "text";
  return `<label>${label}<input name="${name}" type="${type}" value="${escapeHtml(value || "")}" ${required} ${placeholder} ${maxLength} ${min} ${step}></label>`;
}

function fieldsFor(kind, record = {}) {
  if (kind === "category") {
    return [
      fieldMarkup("Nombre", "name", record.name, { required: true, maxLength: 80 }),
      fieldMarkup("Descripción (opcional)", "description", record.description, { maxLength: 300 }),
      fieldMarkup("URL de imagen (opcional)", "image", record.image, { type: "url" })
    ].join("");
  }
  if (kind === "country") {
    return [
      fieldMarkup("Nombre", "name", record.name, { required: true, maxLength: 80 }),
      fieldMarkup("Código (por ejemplo, CO)", "code", record.code, { required: true, maxLength: 3 }),
      fieldMarkup("Bandera o emoji (opcional)", "flag", record.flag, { maxLength: 100 }),
      fieldMarkup("URL de imagen (opcional)", "image", record.image, { type: "url" })
    ].join("");
  }

  const countryId = record.country && record.country._id ? record.country._id : record.country;
  const categoryId = record.category && record.category._id ? record.category._id : record.category;
  return [
    fieldMarkup("Nombre", "name", record.name, { required: true, maxLength: 100 }),
    fieldMarkup("Descripción (opcional)", "description", record.description, { maxLength: 500 }),
    fieldMarkup("Precio", "price", record.price, { type: "number", required: true, min: 0, step: "0.01" }),
    fieldMarkup("URL de imagen (opcional)", "image", record.image, { type: "url" }),
    `<label>País<select name="country" required>
      <option value="">Selecciona un país</option>
      ${countries.map((country) => `<option value="${escapeHtml(country._id)}" ${country._id === countryId ? "selected" : ""}>${escapeHtml(country.name)}</option>`).join("")}
    </select></label>`,
    `<label>Categoría<select name="category" required>
      <option value="">Selecciona una categoría</option>
      ${categories.map((category) => `<option value="${escapeHtml(category._id)}" ${category._id === categoryId ? "selected" : ""}>${escapeHtml(category.name)}</option>`).join("")}
    </select></label>`,
    `<label>Disponibilidad<select name="available">
      <option value="true" ${record.available !== false ? "selected" : ""}>Disponible</option>
      <option value="false" ${record.available === false ? "selected" : ""}>No disponible</option>
    </select></label>`
  ].join("");
}

function showRecordDialog(kind, record = null, readOnly = false) {
  editingRecord = record ? { kind, id: record._id } : { kind, id: null };
  const kindNames = { category: "categoría", country: "país", product: "producto" };
  const kindName = kindNames[kind];
  elements.dialogTitle.textContent = readOnly
    ? `Detalle de ${kindName}`
    : record ? `Editar ${kindName}` : `Nueva ${kindName}`;
  document.querySelector("#dialog-eyebrow").textContent = kindName.toUpperCase();
  elements.dialogFields.innerHTML = fieldsFor(kind, record || {});
  elements.dialogFields.querySelectorAll("input, select").forEach((field) => {
    field.disabled = readOnly;
    if (field.tagName === "INPUT") field.readOnly = readOnly;
  });
  elements.saveButton.hidden = readOnly;
  elements.recordForm.dataset.readOnly = String(readOnly);
  elements.dialog.showModal();
}

async function openRecord(kind, id, action) {
  showLoading(true);
  try {
    const resources = { category: "categories", country: "countries", product: "products" };
    const resource = resources[kind];
    const response = await axios.get(
      `${API_URL}/${resource}/${encodeURIComponent(id)}`,
      getAuthOptions()
    );
    const record = response.data.data;
    showRecordDialog(kind, record, action === "view");
  } catch (error) {
    notify(getErrorMessage(error), "error");
  } finally {
    showLoading(false);
  }
}

async function deleteRecord(kind, id) {
  const kindNames = { category: "esta categoría", country: "este país", product: "este producto" };
  const kindName = kindNames[kind];
  if (!window.confirm(`¿Seguro que quieres eliminar ${kindName}?`)) return;

  const resources = { category: "categories", country: "countries", product: "products" };
  const resource = resources[kind];
  showLoading(true);
  try {
    await axios.delete(
      `${API_URL}/${resource}/${encodeURIComponent(id)}`,
      getAuthOptions()
    );
    const label = { category: "Categoría", country: "País", product: "Producto" }[kind];
    notify(`${label} eliminado correctamente.`);
    await loadRecords();
  } catch (error) {
    if (error.response && error.response.status === 409) {
      notify(`${getErrorMessage(error)}. Elimina o reasigna primero los productos relacionados.`, "error");
    } else {
      notify(getErrorMessage(error), "error");
    }
  } finally {
    showLoading(false);
  }
}

document.querySelectorAll(".tab").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((tab) => tab.classList.remove("is-active"));
    document.querySelectorAll(".tab-panel").forEach((panel) => { panel.hidden = true; });
    button.classList.add("is-active");
    document.getElementById(button.dataset.panel).hidden = false;

    const titles = {
      "dashboard-panel": ["Dashboard", "Resumen general de FoodAdmin"],
      "categories-panel": ["Categorías", "Administra las categorías disponibles"],
      "products-panel": ["Productos", "Administra los productos disponibles"],
      "countries-panel": ["Países", "Administra los países disponibles"],
      "client-panel": ["Registrar cliente", "Crea una cuenta nueva de cliente"],
      "lookups-panel": ["Datos para formularios", "Opciones consultadas desde la API"]
    };
    const pageTitle = titles[button.dataset.panel];
    elements.pageTitle.textContent = pageTitle[0];
    elements.pageSubtitle.textContent = pageTitle[1];
  });
});

document.querySelectorAll("[data-create]").forEach((button) => {
  button.addEventListener("click", () => showRecordDialog(button.dataset.create));
});

document.querySelectorAll("[data-close]").forEach((button) => {
  button.addEventListener("click", () => elements.dialog.close());
});

document.querySelector("#categories-panel").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const { action, kind, id } = button.dataset;
  if (action === "delete") deleteRecord(kind, id);
  else openRecord(kind, id, action);
});

document.querySelector("#countries-panel").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const { action, kind, id } = button.dataset;
  if (action === "delete") deleteRecord(kind, id);
  else openRecord(kind, id, action);
});

document.querySelector("#products-panel").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const { action, kind, id } = button.dataset;
  if (action === "delete") deleteRecord(kind, id);
  else openRecord(kind, id, action);
});

elements.recordForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!editingRecord || elements.recordForm.dataset.readOnly === "true") return;

  const formData = new FormData(elements.recordForm);
  const body = Object.fromEntries(formData.entries());
  body.name = body.name.trim();
  if (editingRecord.kind === "country") body.code = body.code.trim().toUpperCase();
  for (const key of Object.keys(body)) {
    if (typeof body[key] === "string") body[key] = body[key].trim();
  }
  if (editingRecord.kind === "category" && !body.description) delete body.description;
  if (!body.image) delete body.image;
  if (editingRecord.kind === "country" && !body.flag) delete body.flag;
  if (editingRecord.kind === "product") {
    body.price = Number(body.price);
    body.available = body.available === "true";
    if (!body.description) delete body.description;
  }

  const resources = { category: "categories", country: "countries", product: "products" };
  const resource = resources[editingRecord.kind];
  const labels = { category: "Categoría", country: "País", product: "Producto" };
  const label = labels[editingRecord.kind];
  const isEditing = Boolean(editingRecord.id);
  showLoading(true);
  elements.saveButton.disabled = true;
  try {
    if (isEditing) {
      await axios.put(
        `${API_URL}/${resource}/${encodeURIComponent(editingRecord.id)}`,
        body,
        getAuthOptions()
      );
    } else {
      await axios.post(
        `${API_URL}/${resource}`,
        body,
        getAuthOptions()
      );
    }
    elements.dialog.close();
    notify(`${label} ${isEditing ? "actualizado" : "creado"} correctamente.`);
    await loadRecords();
  } catch (error) {
    notify(getErrorMessage(error), "error");
  } finally {
    elements.saveButton.disabled = false;
    showLoading(false);
  }
});

elements.clientForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(elements.clientForm);
  const cliente = {
    name: String(formData.get("name") || "").trim(),
    email: String(formData.get("email") || "").trim(),
    password: String(formData.get("password") || ""),
    phone: String(formData.get("phone") || "").trim()
  };
  if (!cliente.phone) delete cliente.phone;

  showLoading(true);
  try {
    const response = await fetch(`${API_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cliente)
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.message || `No se pudo registrar el cliente (${response.status}).`);
    }

    elements.clientForm.reset();
    notify(result.message || "Cliente registrado correctamente.");
  } catch (error) {
    notify(error.message || "No fue posible registrar el cliente.", "error");
  } finally {
    showLoading(false);
  }
});

elements.loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(elements.loginForm);
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const submitButton = elements.loginForm.querySelector("button[type=submit]");
  showLoading(true);
  submitButton.disabled = true;
  try {
    const user = await login(email, password);
    elements.loginForm.reset();
    setSession(user);
    notify("Sesión iniciada. Cargando datos.");
    await loadRecords();
    await loadLookupLists();
  } catch (error) {
    notify(getErrorMessage(error), "error");
  } finally {
    submitButton.disabled = false;
    showLoading(false);
  }
});

elements.logoutButton.addEventListener("click", () => {
  clearSession();
  notify("Sesión cerrada.");
});

document.querySelector("#refresh-button").addEventListener("click", async () => {
  await loadRecords();
  try {
    await loadLookupLists();
  } catch (error) {
    notify(getErrorMessage(error), "error");
  }
});

if (sessionStorage.getItem(TOKEN_KEY)) {
  setSession(null);
  loadRecords();
  loadLookupLists().catch((error) => notify(getErrorMessage(error), "error"));
}
