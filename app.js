const elements = {
  form: document.querySelector("#filter-form"),
  search: document.querySelector("#search-input"),
  category: document.querySelector("#category-filter"),
  location: document.querySelector("#location-filter"),
  clear: document.querySelector("#clear-filters"),
  list: document.querySelector("#internship-list"),
  summary: document.querySelector("#results-summary"),
  loading: document.querySelector("#loading-state"),
  error: document.querySelector("#error-state"),
  empty: document.querySelector("#empty-state"),
  pagination: document.querySelector("#pagination"),
  previous: document.querySelector("#previous-page"),
  next: document.querySelector("#next-page"),
  pageIndicator: document.querySelector("#page-indicator"),
  dialog: document.querySelector("#application-dialog"),
  applicationForm: document.querySelector("#application-form"),
  toast: document.querySelector("#toast"),
};

const state = { page: 1, totalPages: 0, searchTimer: null, toastTimer: null };

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function showStatus(status) {
  elements.loading.hidden = status !== "loading";
  elements.error.hidden = status !== "error";
  elements.empty.hidden = status !== "empty";
  elements.list.hidden = status !== "ready";
  elements.pagination.hidden = status !== "ready" || state.totalPages <= 1;
}

async function loadFilters() {
  try {
    const response = await fetch("/api/filters");
    if (!response.ok) throw new Error("Could not load filters.");
    const filters = await response.json();
    for (const [select, values] of [[elements.category, filters.categories], [elements.location, filters.locations]]) {
      for (const value of values) {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = value;
        select.append(option);
      }
    }
  } catch {
    showToast("Categories and locations could not load. You can still search by keyword.");
  }
}

function renderCard(internship) {
  const initials = internship.company.trim().slice(0, 1);
  const description = internship.description.length > 155
    ? `${internship.description.slice(0, 152)}…`
    : internship.description;
  return `
    <article class="internship-card">
      <div class="card-top">
        <span class="company-badge" aria-hidden="true">${escapeHtml(initials)}</span>
        <span class="category-pill">${escapeHtml(internship.category)}</span>
      </div>
      <h3 class="card-title">${escapeHtml(internship.title)}</h3>
      <p class="card-company">${escapeHtml(internship.company)}</p>
      <p class="card-description">${escapeHtml(description)}</p>
      <div class="card-meta">
        <span class="meta-item"><span class="meta-symbol" aria-hidden="true">⌖</span>${escapeHtml(internship.location)}</span>
        <span class="meta-item"><span class="meta-symbol" aria-hidden="true">◷</span>${escapeHtml(internship.duration)}</span>
      </div>
      <div class="card-footer">
        <p class="card-stipend">${escapeHtml(internship.stipend)}</p>
        <button class="apply-button" type="button" data-apply-id="${internship.id}" data-title="${escapeHtml(internship.title)}" data-company="${escapeHtml(internship.company)}">
          Apply now <span aria-hidden="true">↗</span>
        </button>
      </div>
    </article>`;
}

async function loadInternships() {
  showStatus("loading");
  elements.summary.textContent = "Finding thoughtful opportunities…";
  const params = new URLSearchParams({ page: String(state.page), limit: "9" });
  if (elements.search.value.trim()) params.set("q", elements.search.value.trim());
  if (elements.category.value) params.set("category", elements.category.value);
  if (elements.location.value) params.set("location", elements.location.value);

  try {
    const response = await fetch(`/api/internships?${params}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || "Could not load internships.");
    state.totalPages = data.pagination.totalPages;
    if (data.items.length === 0) {
      elements.list.replaceChildren();
      elements.summary.textContent = "No internships found";
      showStatus("empty");
      return;
    }

    elements.list.innerHTML = data.items.map(renderCard).join("");
    elements.summary.innerHTML = `<strong>${data.pagination.total} ${data.pagination.total === 1 ? "opportunity" : "opportunities"}</strong> to explore`;
    elements.pageIndicator.textContent = `Page ${data.pagination.page} of ${Math.max(1, data.pagination.totalPages)}`;
    elements.previous.disabled = data.pagination.page <= 1;
    elements.next.disabled = data.pagination.page >= data.pagination.totalPages;
    showStatus("ready");
  } catch {
    elements.summary.textContent = "Opportunities are taking a moment";
    showStatus("error");
  }
}

function clearFieldErrors() {
  for (const field of ["name", "email", "phone", "coverLetter"]) {
    const input = elements.applicationForm.elements.namedItem(field);
    input.removeAttribute("aria-invalid");
    document.querySelector(`#${field}-error`).textContent = "";
  }
}

function displayFieldErrors(errors) {
  for (const [field, message] of Object.entries(errors)) {
    const input = elements.applicationForm.elements.namedItem(field);
    const error = document.querySelector(`#${field}-error`);
    if (input && error) {
      input.setAttribute("aria-invalid", "true");
      error.textContent = message;
    }
  }
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.hidden = false;
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => { elements.toast.hidden = true; }, 4500);
}

async function startApplication(button) {
  elements.applicationForm.reset();
  clearFieldErrors();
  document.querySelector("#application-message").hidden = true;
  document.querySelector("#application-internship-id").value = button.dataset.applyId;
  document.querySelector("#dialog-role").textContent = `${button.dataset.title} · ${button.dataset.company}`;
  document.querySelector("#letter-count").textContent = "0";
  elements.dialog.showModal();
  document.querySelector("#applicant-name").focus();
}

elements.form.addEventListener("submit", (event) => {
  event.preventDefault();
  state.page = 1;
  loadInternships();
});
elements.search.addEventListener("input", () => {
  window.clearTimeout(state.searchTimer);
  state.searchTimer = window.setTimeout(() => {
    state.page = 1;
    loadInternships();
  }, 250);
});
elements.category.addEventListener("change", () => { state.page = 1; loadInternships(); });
elements.location.addEventListener("change", () => { state.page = 1; loadInternships(); });
elements.clear.addEventListener("click", () => {
  elements.form.reset();
  state.page = 1;
  loadInternships();
  elements.search.focus();
});
elements.previous.addEventListener("click", () => {
  if (state.page > 1) { state.page -= 1; loadInternships(); }
});
elements.next.addEventListener("click", () => {
  if (state.page < state.totalPages) { state.page += 1; loadInternships(); }
});
document.querySelector("#retry-button").addEventListener("click", loadInternships);
elements.list.addEventListener("click", (event) => {
  const button = event.target.closest("[data-apply-id]");
  if (button) startApplication(button);
});
document.querySelector("#close-dialog").addEventListener("click", () => elements.dialog.close());
elements.dialog.addEventListener("click", (event) => {
  if (event.target === elements.dialog) elements.dialog.close();
});
elements.applicationForm.elements.namedItem("coverLetter").addEventListener("input", (event) => {
  document.querySelector("#letter-count").textContent = String(event.target.value.length);
});
elements.applicationForm.addEventListener("input", (event) => {
  const field = event.target.name;
  if (["name", "email", "phone", "coverLetter"].includes(field)) {
    event.target.removeAttribute("aria-invalid");
    document.querySelector(`#${field}-error`).textContent = "";
  }
});
elements.applicationForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearFieldErrors();
  const formData = new FormData(elements.applicationForm);
  const payload = Object.fromEntries(formData.entries());
  const button = document.querySelector("#application-submit");
  const message = document.querySelector("#application-message");
  button.disabled = true;
  button.innerHTML = '<span class="spinner" aria-hidden="true"></span> Sending…';
  message.hidden = true;

  try {
    const response = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
      if (response.status === 400 && data.error?.fields) {
        displayFieldErrors(data.error.fields);
      }
      throw new Error(data.error?.message || "Your application could not be sent.");
    }
    message.textContent = "You’re all set — your application has been sent.";
    message.className = "form-message success";
    message.hidden = false;
    showToast("Application sent. Good luck with your next step!");
    window.setTimeout(() => elements.dialog.close(), 1500);
  } catch (error) {
    message.textContent = error.message || "We couldn’t send your application. Please try again.";
    message.className = "form-message";
    message.hidden = false;
  } finally {
    button.disabled = false;
    button.innerHTML = 'Send application <span aria-hidden="true">↗</span>';
  }
});
document.querySelector("#current-year").textContent = String(new Date().getFullYear());

loadFilters();
loadInternships();
