const PRODUCTION_API_BASE = "https://felisede.up.railway.app";
const DEFAULT_API_BASE = ["localhost", "127.0.0.1"].includes(window.location.hostname)
  ? "http://localhost:8080"
  : PRODUCTION_API_BASE;
const API_BASE = (localStorage.getItem("lp_api_base") || DEFAULT_API_BASE).replace(/\/$/, "");
const envChip = document.getElementById("env-chip");
const toastEl = document.getElementById("toast");
const loginScreen = document.getElementById("login-screen");
const loginForm = document.getElementById("login-form");
const loginUsernameInput = document.getElementById("login-username");
const loginPasswordInput = document.getElementById("login-password");
const loginError = document.getElementById("login-error");
const logoutBtn = document.getElementById("logout-btn");

const sectionListEl = document.getElementById("section-list");
const addSectionBtn = document.getElementById("add-section");
const saveSectionsBtn = document.getElementById("save-sections");
const refreshSectionsBtn = document.getElementById("refresh-sections");
const refreshGalleryBtn = document.getElementById("refresh-gallery");
const galleryGrid = document.getElementById("gallery-grid");
const createImageForm = document.getElementById("create-image-form");

const refreshOptionsBtn = document.getElementById("refresh-options");
const saveOptionItemsBtn = document.getElementById("save-option-items");
const addOptionGroupBtn = document.getElementById("add-option-group");
const optionGroupListEl = document.getElementById("option-group-list");
const optionEmptyState = document.getElementById("option-empty-state");
const optionEditorContent = document.getElementById("option-editor-content");
const optionGroupSlugInput = document.getElementById("option-group-slug");
const optionGroupTitleInput = document.getElementById("option-group-title");
const optionGroupDescriptionInput = document.getElementById("option-group-description");
const optionGroupMultiSelect = document.getElementById("option-group-multi");
const saveOptionGroupBtn = document.getElementById("save-option-group");
const addOptionItemBtn = document.getElementById("add-option-item");
const optionItemListEl = document.getElementById("option-item-list");
const optionSectionNameEl = document.getElementById("option-section-name");
const optionEditorHeadingEl = document.getElementById("option-editor-heading");
const optionEditorTypeEl = document.getElementById("option-editor-type");
const optionItemHintEl = document.getElementById("option-item-hint");
const refreshSubmissionsBtn = document.getElementById("refresh-submissions");
const submissionListEl = document.getElementById("submission-list");
const submissionDetailEl = document.getElementById("submission-detail");

let sections = [];
let galleryItems = [];
let submissions = [];
let activeSubmissionId = null;
let optionGroups = [];
let formSections = [];
let activeOptionGroup = null;
let optionItems = [];
let optionItemsDirty = false;
let optionGroupDirty = false;

const ADMIN_USERNAME = "felisede";
const ADMIN_PASSWORD = "felisede";
const ADMIN_SESSION_KEY = "felisede_admin_logged_in";
let adminStarted = false;

function showToast(message, variant = "info") {
  toastEl.textContent = message;
  toastEl.style.background = variant === "error" ? "rgba(255,60,60,0.9)" : "rgba(15,15,15,0.9)";
  toastEl.classList.add("visible");
  setTimeout(() => toastEl.classList.remove("visible"), 2800);
}

function updateEnvChip(statusText, color) {
  envChip.textContent = statusText;
  envChip.style.borderColor = color;
  envChip.style.color = color;
}

function isAdminLoggedIn() {
  return sessionStorage.getItem(ADMIN_SESSION_KEY) === "1";
}

function showAdminApp() {
  document.body.classList.remove("auth-locked");
  loginError?.classList.remove("visible");
  if (!adminStarted) {
    adminStarted = true;
    startAdmin();
  }
}

function showLogin() {
  document.body.classList.add("auth-locked");
  loginForm?.reset();
  loginUsernameInput?.focus();
}

function startAdmin() {
  loadSections();
  loadGallery();
  loadSubmissions();
  if (refreshOptionsBtn) {
    loadOptionGroups();
  }
}

function handleLoginSubmit(event) {
  event.preventDefault();
  const username = loginUsernameInput?.value.trim() || "";
  const password = loginPasswordInput?.value || "";
  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    sessionStorage.setItem(ADMIN_SESSION_KEY, "1");
    showAdminApp();
    return;
  }
  loginError?.classList.add("visible");
  loginPasswordInput?.select();
}

async function fetchJSON(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || res.statusText);
  }
  if (res.status === 204) return null;
  return res.json();
}

async function loadSections() {
  if (!refreshSectionsBtn || !sectionListEl) return;
  try {
    refreshSectionsBtn.disabled = true;
    const data = await fetchJSON("/api/content");
    sections = data.sections;
    renderSections();
    updateEnvChip("API connected", "#4cdf9a");
  } catch (err) {
    showToast(`Lỗi tải section: ${err.message}`, "error");
    updateEnvChip("API error", "#ff7a7a");
  } finally {
    refreshSectionsBtn.disabled = false;
  }
}

function renderSections() {
  if (!sectionListEl) return;
  sectionListEl.innerHTML = "";
  sections.forEach((section, idx) => {
    sectionListEl.appendChild(buildSectionCard(section, idx));
  });
}

function buildSectionCard(section, idx) {
  const card = document.createElement("div");
  card.className = "section-card";
  card.innerHTML = `
    <div class="section-card-header">
      <div>
        <h3>${section.title || "Chưa đặt tiêu đề"}</h3>
        <small>${section.section}</small>
      </div>
      <div class="section-actions">
        <button class="ghost-btn" data-action="duplicate">Duplicate</button>
        <button class="muted-btn" data-action="delete">Xóa</button>
      </div>
    </div>
    <label>Mã section</label>
    <input type="text" name="section" value="${section.section}" />
    <label>Tiêu đề</label>
    <input type="text" name="title" value="${section.title}" />
    <label>Subtitle</label>
    <input type="text" name="subtitle" value="${section.subtitle || ""}" />
    <label>Nội dung</label>
    <textarea name="body">${section.body || ""}</textarea>
  `;

  card.querySelectorAll("input, textarea").forEach((input) => {
    input.addEventListener("input", () => {
      const name = input.name;
      sections[idx][name] = input.value;
    });
  });

  card.querySelector("[data-action='delete']").addEventListener("click", () => {
    sections.splice(idx, 1);
    renderSections();
  });

  card.querySelector("[data-action='duplicate']").addEventListener("click", () => {
    sections.splice(idx + 1, 0, { ...section, section: `${section.section}_copy` });
    renderSections();
  });

  return card;
}

addSectionBtn?.addEventListener("click", () => {
  sections.push({ section: `section_${Date.now()}`, title: "Tiêu đề mới", subtitle: "", body: "" });
  renderSections();
});

saveSectionsBtn?.addEventListener("click", async () => {
  try {
    saveSectionsBtn.disabled = true;
    const payload = { sections };
    await fetchJSON("/api/content", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    showToast("Đã lưu nội dung");
    loadSections();
  } catch (err) {
    showToast(`Lỗi lưu: ${err.message}`, "error");
  } finally {
    saveSectionsBtn.disabled = false;
  }
});

refreshSectionsBtn?.addEventListener("click", loadSections);

async function loadSubmissions() {
  if (!refreshSubmissionsBtn || !submissionListEl) return;
  try {
    refreshSubmissionsBtn.disabled = true;
    const data = await fetchJSON("/api/submissions");
    submissions = data.submissions || [];
    if (!activeSubmissionId && submissions[0]) activeSubmissionId = submissions[0].id;
    renderSubmissions();
  } catch (err) {
    showToast(`Lỗi tải câu trả lời: ${err.message}`, "error");
  } finally {
    refreshSubmissionsBtn.disabled = false;
  }
}

function renderSubmissions() {
  if (!submissionListEl || !submissionDetailEl) return;
  submissionListEl.innerHTML = "";
  if (!submissions.length) {
    submissionListEl.innerHTML = `<div class="option-group-empty">Chưa có câu trả lời nào.</div>`;
    submissionDetailEl.innerHTML = `<div class="option-empty">Chưa có dữ liệu để hiển thị.</div>`;
    return;
  }

  submissions.forEach((submission) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "submission-list-item" + (submission.id === activeSubmissionId ? " active" : "");
    item.innerHTML = `
      <strong>${escapeHTML(submission.customer_name || "Khách hàng")}</strong>
      <span>${escapeHTML(submission.phone || "")}</span>
      <small>${escapeHTML(submission.submission_code || "")}</small>
    `;
    item.addEventListener("click", () => {
      activeSubmissionId = submission.id;
      renderSubmissions();
    });
    submissionListEl.appendChild(item);
  });

  const active = submissions.find((submission) => submission.id === activeSubmissionId) || submissions[0];
  renderSubmissionDetail(active);
}

function renderSubmissionDetail(submission) {
  const payload = submission.payload || {};
  const visuals = payload.visual_selections || {};
  const rows = [
    { label: "Mã tra cứu", value: submission.submission_code },
    { label: "Họ tên", value: payload.ho_ten || submission.customer_name },
    { label: "Số điện thoại", value: payload.so_dien_thoai || submission.phone },
    { label: "Email", value: payload.email || submission.email || "Không có" },
    { label: "Địa chỉ", value: payload.dia_chi || "Không có" },
    { label: "Loại công trình", value: payload.loai_cong_trinh || "Không có" },
    { label: "Diện tích", value: payload.dien_tich ? `${payload.dien_tich} m²` : "Không có" },
    { label: "Phòng thiết kế", value: payload.selected_rooms || listValue(payload.rooms) },
    { label: "Kiến trúc thiết kế", value: payload.kien_truc_thiet_ke || payload.architecture_styles, visual: visuals.architecture_styles },
    { label: "Nội thất thiết kế", value: payload.noi_that_thiet_ke || payload.interior_styles, visual: visuals.interior_styles },
    { label: "Colour combo", value: payload.colour_combo, visual: visuals.colour_combo },
    { label: "Material", value: payload.materials, visual: visuals.materials },
    { label: "Thói quen", value: payload.thoi_quen },
    { label: "Sở thích", value: payload.so_thich },
    { label: "Lý do xây dựng", value: payload.ly_do || "Không có" },
    { label: "Kỳ vọng", value: payload.ky_vong },
    { label: "Ưu tiên", value: payload.uu_tien || "Không có" },
    { label: "Ngân sách", value: payload.ngan_sach || "Không có" },
    { label: "Ưu tiên phân bổ", value: payload.uu_tien_phan_bo || "Không có" },
    { label: "Mức hoàn thiện", value: payload.muc_hoan_thien || "Không có" },
    { label: "Thời gian hoàn thành", value: payload.thoi_gian_thi_cong || "Không có" },
    { label: "Các mốc quan trọng", value: payload.cac_moc_quan_trong || "Không có" },
    { label: "Phong cách mong muốn", value: payload.khao_sat_phong_cach || "Không có" },
    { label: "Hình ảnh tham khảo", value: payload.khao_sat_hinh_anh || "Không có" },
    { label: "Điều không thích", value: payload.khao_sat_khong_gian || "Không có" },
  ];

  submissionDetailEl.innerHTML = `
    <div class="submission-detail-head">
      <div>
        <p class="panel-label">Chi tiết</p>
        <h3>${escapeHTML(submission.customer_name || "Khách hàng")}</h3>
      </div>
      <div class="submission-detail-actions">
        <span class="badge">${escapeHTML(formatDateTime(submission.created_at))}</span>
        <button class="danger-inline" type="button" data-action="delete-submission" data-id="${submission.id}">Xóa câu trả lời</button>
      </div>
    </div>
    <div class="submission-code">${escapeHTML(submission.submission_code || "")}</div>
    <div class="submission-rows">
      ${rows.map((row) => `
        <div class="submission-row">
          <span>${escapeHTML(row.label)}</span>
          ${renderVisualPreview(row.visual)}
          <strong>${escapeHTML(listValue(row.value))}</strong>
        </div>
      `).join("")}
    </div>
    ${Array.isArray(payload.rooms) && payload.rooms.length ? `
      <h4 class="submission-section-title">Chi tiết phòng</h4>
      <div class="submission-room-list">
        ${payload.rooms.map((room) => `
          <div class="submission-room-card">
            <strong>${escapeHTML(room.room || "")}</strong>
            <p>Diện tích: ${escapeHTML(room.dien_tich || "Không có")}</p>
            <p>Yêu cầu: ${escapeHTML(listValue(room.yeu_cau))}</p>
            <p>Vật liệu: ${escapeHTML(listValue(room.vat_lieu))}</p>
          </div>
        `).join("")}
      </div>
    ` : ""}
  `;
  submissionDetailEl.querySelector("[data-action='delete-submission']")?.addEventListener("click", () => {
    deleteSubmission(submission.id);
  });
}

async function deleteSubmission(id) {
  const submission = submissions.find((item) => item.id === id);
  const label = submission?.customer_name || `#${id}`;
  if (!confirm(`Xóa câu trả lời của ${label}?`)) return;

  try {
    await fetchJSON(`/api/submissions/${id}`, { method: "DELETE" });
    submissions = submissions.filter((item) => item.id !== id);
    activeSubmissionId = submissions[0]?.id || null;
    renderSubmissions();
    showToast("Đã xóa câu trả lời");
  } catch (err) {
    showToast(`Không xóa được câu trả lời: ${err.message}`, "error");
  }
}

function listValue(value) {
  if (value === undefined || value === null || value === "") return "Không có";
  if (Array.isArray(value)) {
    if (!value.length) return "Không có";
    return value.map((entry) => {
      if (entry && typeof entry === "object") return entry.room || entry.name || entry.label || JSON.stringify(entry);
      return String(entry);
    }).join(", ");
  }
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function renderVisualPreview(value) {
  const items = flattenVisualItems(value).filter((item) => item.image_url);
  if (!items.length) return "";
  return `
    <div class="submission-visual-list">
      ${items.map((item) => `
        <div class="submission-visual-item" title="${escapeAttr(item.name || "")}">
          <img src="${escapeAttr(item.image_url)}" alt="${escapeAttr(item.name || "")}" loading="lazy" />
          <small>${escapeHTML(item.name || "")}</small>
        </div>
      `).join("")}
    </div>
  `;
}

function flattenVisualItems(value) {
  if (!value) return [];
  const arr = Array.isArray(value) ? value : [value];
  return arr.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const own = entry.image_url ? [{ name: entry.name || entry.label || entry.id || "", image_url: entry.image_url }] : [];
    const children = Array.isArray(entry.items)
      ? entry.items
          .filter((item) => item && typeof item === "object" && item.image_url)
          .map((item) => ({
            name: item.category ? `${item.category}: ${item.name || item.id || ""}` : (item.name || item.label || item.id || ""),
            image_url: item.image_url,
          }))
      : [];
    return [...own, ...children];
  });
}

function formatDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("vi-VN");
}

refreshSubmissionsBtn?.addEventListener("click", loadSubmissions);

/* Gallery logic */
async function loadGallery() {
  if (!refreshGalleryBtn || !galleryGrid) return;
  try {
    refreshGalleryBtn.disabled = true;
    const data = await fetchJSON("/api/images");
    galleryItems = data.images;
    renderGallery();
  } catch (err) {
    showToast(`Lỗi tải gallery: ${err.message}`, "error");
  } finally {
    refreshGalleryBtn.disabled = false;
  }
}

function renderGallery() {
  if (!galleryGrid) return;
  galleryGrid.innerHTML = "";
  galleryItems.forEach((item) => {
    galleryGrid.appendChild(buildGalleryCard(item));
  });
}

function buildGalleryCard(item) {
  const cover = item.cloudinary_url || item.url || "https://placehold.co/600x400?text=No+Image";
  const card = document.createElement("article");
  card.className = "gallery-card";
  card.innerHTML = `
    <img src="${cover}" alt="${item.label}" loading="lazy" />
    <div class="gallery-card-content">
      <div>
        <h4>${item.label}</h4>
        <p>${item.description || ""}</p>
      </div>
      <footer>
        <span class="badge">${item.width || "?"} × ${item.height || "?"}</span>
        <div class="card-actions">
          <button data-action="edit">Sửa</button>
          <button class="danger" data-action="delete">Xóa</button>
        </div>
      </footer>
    </div>
  `;

  card.querySelector("[data-action='delete']").addEventListener("click", () => deleteImage(item.id));
  card.querySelector("[data-action='edit']").addEventListener("click", () => openEditModal(item));

  return card;
}

createImageForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const formData = new FormData(createImageForm);
    await fetch(`${API_BASE}/api/images`, {
      method: "POST",
      body: formData,
    }).then((res) => {
      if (!res.ok) throw new Error("Upload thất bại");
      return res.json();
    });
    createImageForm.reset();
    showToast("Đã thêm ảnh mới");
    loadGallery();
  } catch (err) {
    showToast(err.message, "error");
  }
});

async function deleteImage(id) {
  if (!confirm("Xóa ảnh này?")) return;
  try {
    await fetchJSON(`/api/images/${id}`, { method: "DELETE" });
    showToast("Đã xóa ảnh");
    loadGallery();
  } catch (err) {
    showToast(err.message, "error");
  }
}

function openEditModal(item) {
  const modal = document.createElement("dialog");
  modal.className = "modal";
  modal.innerHTML = `
    <form method="dialog">
      <h3>Cập nhật ảnh</h3>
      <label>Tên</label>
      <input type="text" name="label" value="${item.label}" />
      <label>Mô tả</label>
      <textarea name="description">${item.description || ""}</textarea>
      <label>URL</label>
      <input type="url" name="url" value="${item.url || ""}" />
      <label>Upload ảnh mới</label>
      <input type="file" name="file" accept="image/*" />
      <div class="form-grid">
        <div>
          <label>Width</label>
          <input type="number" name="width" value="${item.width || ""}" />
        </div>
        <div>
          <label>Height</label>
          <input type="number" name="height" value="${item.height || ""}" />
        </div>
      </div>
      <div class="modal-actions">
        <button value="cancel">Hủy</button>
        <button type="submit" class="primary-btn">Lưu</button>
      </div>
    </form>
  `;
  document.body.appendChild(modal);
  modal.showModal();

  modal.addEventListener("close", () => {
    modal.remove();
  });

  modal.querySelector("form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(event.target);
    try {
      await fetch(`${API_BASE}/api/images/${item.id}`, {
        method: "PUT",
        body: formData,
      }).then((res) => {
        if (!res.ok) throw new Error("Cập nhật thất bại");
        return res.json();
      });
      showToast("Đã cập nhật ảnh");
      modal.close();
      loadGallery();
    } catch (err) {
      showToast(err.message, "error");
    }
  });
}

/* Option group & items logic */

function refreshOptionActionsState() {
  const hasGroup = Boolean(activeOptionGroup);
  if (optionEditorContent && optionEmptyState) {
    optionEditorContent.classList.toggle("visible", hasGroup);
    optionEmptyState.style.display = hasGroup ? "none" : "block";
  }
  if (addOptionItemBtn) addOptionItemBtn.disabled = !hasGroup;
  if (saveOptionGroupBtn) saveOptionGroupBtn.disabled = !hasGroup || !optionGroupDirty;
  if (saveOptionItemsBtn) saveOptionItemsBtn.disabled = !hasGroup || !optionItemsDirty;
}

function renderOptionGroupList() {
  if (!optionGroupListEl) return;
  optionGroupListEl.innerHTML = "";
  if (!optionGroups.length) {
    const empty = document.createElement("li");
    empty.className = "option-group-empty";
    empty.textContent = "Chưa có nhóm nào";
    optionGroupListEl.appendChild(empty);
    return;
  }

  const rendered = new Set();
  formSections.forEach((section) => {
    const sectionGroups = (section.fields || [])
      .map((field) => optionGroups.find((group) => group.slug === field.code))
      .filter(Boolean);
    if (!sectionGroups.length) return;

    const sectionItem = document.createElement("li");
    sectionItem.className = "option-section-label";
    sectionItem.textContent = section.title;
    optionGroupListEl.appendChild(sectionItem);

    sectionGroups.forEach((group) => {
      rendered.add(group.slug);
      optionGroupListEl.appendChild(buildOptionGroupChip(group, section.title));
    });
  });

  optionGroups
    .filter((group) => !rendered.has(group.slug))
    .forEach((group) => optionGroupListEl.appendChild(buildOptionGroupChip(group, "")));
}

function buildOptionGroupChip(group, sectionTitle) {
  const chip = document.createElement("li");
  chip.className = "option-group-chip" + (activeOptionGroup?.slug === group.slug ? " active" : "");
  chip.innerHTML = `
    <div>
      <strong>${escapeHTML(group.title)}</strong>
      <small>${escapeHTML(group.slug)}</small>
    </div>
    <span class="badge">${group.items_count ?? 0}</span>
  `;
  chip.title = sectionTitle || group.title;
  chip.addEventListener("click", () => selectOptionGroup(group.slug));
  return chip;
}

async function loadOptionGroups(preferredSlug) {
  if (!refreshOptionsBtn) return;
  try {
    refreshOptionsBtn.disabled = true;
    const [data, sectionsData] = await Promise.all([
      fetchJSON("/api/options"),
      fetchJSON("/api/options/sections/tables").catch(() => ({ sections: [] })),
    ]);
    optionGroups = data.groups || [];
    formSections = sectionsData.sections || [];
    renderOptionGroupList();

    const candidateSlug = preferredSlug && optionGroups.some((g) => g.slug === preferredSlug)
      ? preferredSlug
      : activeOptionGroup && optionGroups.some((g) => g.slug === activeOptionGroup.slug)
        ? activeOptionGroup.slug
        : optionGroups[0]?.slug;

    if (candidateSlug) {
      await selectOptionGroup(candidateSlug, { silent: true });
    } else {
      activeOptionGroup = null;
      optionItems = [];
      refreshOptionActionsState();
      optionItemListEl.innerHTML = "";
    }
  } catch (err) {
    showToast(`Lỗi tải option groups: ${err.message}`, "error");
  } finally {
    refreshOptionsBtn.disabled = false;
  }
}

async function selectOptionGroup(slug, { silent = false } = {}) {
  if (!slug) return;
  try {
    const data = await fetchJSON(`/api/options/${slug}`);
    activeOptionGroup = data.group;
    optionItems = (data.items || []).map((item) => ({
      ...item,
      metadata: item.metadata ? JSON.parse(JSON.stringify(item.metadata)) : null,
    }));
    optionItems.sort((a, b) => {
      const aOrder = typeof a.sort_order === "number" ? a.sort_order : optionItems.indexOf(a);
      const bOrder = typeof b.sort_order === "number" ? b.sort_order : optionItems.indexOf(b);
      if (aOrder !== bOrder) return bOrder - aOrder;
      return (b.id || 0) - (a.id || 0);
    });
    optionItemsDirty = false;
    optionGroupDirty = false;
    optionGroups = optionGroups.map((group) =>
      group.slug === activeOptionGroup.slug
        ? { ...group, title: activeOptionGroup.title, description: activeOptionGroup.description, items_count: optionItems.length }
        : group
    );
    renderOptionGroupList();
    renderOptionEditor();
    renderOptionItems();
    refreshOptionActionsState();
    if (!silent) showToast(`Đang chỉnh ${activeOptionGroup.title}`);
  } catch (err) {
    if (!silent) showToast(`Không tải được nhóm: ${err.message}`, "error");
  }
}

function renderOptionEditor() {
  if (!optionGroupSlugInput) return;
  if (!activeOptionGroup) {
    optionGroupSlugInput.value = "";
    optionGroupTitleInput.value = "";
    optionGroupDescriptionInput.value = "";
    optionGroupMultiSelect.value = "1";
    if (optionSectionNameEl) optionSectionNameEl.textContent = "Mục";
    if (optionEditorHeadingEl) optionEditorHeadingEl.textContent = "Field";
    if (optionEditorTypeEl) optionEditorTypeEl.textContent = "input";
    optionItemListEl.innerHTML = "";
    refreshOptionActionsState();
    return;
  }
  const meta = getActiveFieldMeta();
  optionGroupSlugInput.value = activeOptionGroup.slug;
  optionGroupTitleInput.value = activeOptionGroup.title || "";
  optionGroupDescriptionInput.value = activeOptionGroup.description || "";
  optionGroupMultiSelect.value = activeOptionGroup.multi_select ? "1" : "0";
  if (optionSectionNameEl) optionSectionNameEl.textContent = meta.section?.title || "Mục";
  if (optionEditorHeadingEl) optionEditorHeadingEl.textContent = activeOptionGroup.title || meta.field?.label || activeOptionGroup.slug;
  if (optionEditorTypeEl) optionEditorTypeEl.textContent = getGroupInputType(activeOptionGroup, meta.field);
  if (optionItemHintEl) optionItemHintEl.textContent = getItemHint(activeOptionGroup.slug);
  refreshOptionActionsState();
}

function getGroupInputType(group, field) {
  if (group?.input_type) return group.input_type;
  return deriveGroupInputType(group, field);
}

function deriveGroupInputType(group, field) {
  const base = String(field?.inputType || "").toLowerCase();
  if (base.includes("card")) return group?.multi_select ? "card checkbox" : "card option";
  return group?.multi_select ? "checkbox" : "option";
}

function renderOptionItems() {
  if (!optionItemListEl) return;
  optionItemListEl.innerHTML = "";
  if (!activeOptionGroup) {
    refreshOptionActionsState();
    return;
  }
  if (!optionItems.length) {
    const empty = document.createElement("div");
    empty.className = "option-group-empty";
    empty.textContent = "Chưa có lựa chọn nào";
    optionItemListEl.appendChild(empty);
    return;
  }

  optionItems.forEach((item, idx) => {
    const card = document.createElement("div");
    const itemMode = getItemMode(activeOptionGroup.slug);
    card.className = `option-item-card option-item-card--${itemMode}`;
    const orderBadge = item.value || `#${idx + 1}`;
    card.innerHTML = buildOptionItemForm(item, idx, itemMode, orderBadge);

    const valueInput = card.querySelector("input[name='value']");
    const labelInput = card.querySelector("input[name='label']");
    const descInput = card.querySelector("textarea[name='description'], input[name='description']");
    const imageInput = card.querySelector("input[name='image_url']");
    const uploadInput = card.querySelector("input[name='image_file']");
    const colorInput = card.querySelector("input[name='accent_color']");
    const paletteColorInputs = card.querySelectorAll("input[data-color-field='hex-picker']");
    const paletteHexInputs = card.querySelectorAll("input[data-color-field='hex']");
    const paletteNameInputs = card.querySelectorAll("input[data-color-field='name']");
    const orderInput = card.querySelector("input[name='sort_order']");
    const iconInput = card.querySelector("input[name='icon']");
    const metadataInput = card.querySelector("textarea[name='metadata']");
    const addMaterialItemBtn = card.querySelector("[data-action='add-material-item']");
    const materialItemNameInputs = card.querySelectorAll("input[data-material-field='name']");
    const materialItemUploadInputs = card.querySelectorAll("input[data-material-field='image-file']");
    const materialItemDeleteBtns = card.querySelectorAll("[data-action='delete-material-item']");
    const deleteBtn = card.querySelector("[data-action='delete']");
    const titleEl = card.querySelector("h4");
    const badgeEl = card.querySelector(".badge");

    if (valueInput) {
      valueInput.addEventListener("input", (event) => {
        optionItems[idx].value = event.target.value.trim();
        badgeEl.textContent = optionItems[idx].value || `#${idx + 1}`;
        markOptionItemsDirty();
      });
    }

    if (labelInput) {
      labelInput.addEventListener("input", (event) => {
        optionItems[idx].label = event.target.value;
        titleEl.textContent = event.target.value || "Lựa chọn mới";
        markOptionItemsDirty();
      });
    }

    if (descInput) {
      descInput.addEventListener("input", (event) => {
        optionItems[idx].description = event.target.value;
        markOptionItemsDirty();
      });
    }

    if (imageInput) {
      imageInput.addEventListener("input", (event) => {
        optionItems[idx].image_url = event.target.value;
        markOptionItemsDirty();
      });
    }

    if (uploadInput) {
      uploadInput.addEventListener("change", (event) => {
        uploadOptionImage(event.target.files?.[0], idx, card);
      });
    }

    if (colorInput) {
      colorInput.addEventListener("change", (event) => {
        const raw = event.target.value.trim();
        if (!raw) {
          optionItems[idx].accent_color = "";
        } else {
          optionItems[idx].accent_color = raw.startsWith("#") ? raw : `#${raw}`;
          event.target.value = optionItems[idx].accent_color;
        }
        markOptionItemsDirty();
      });
    }

    paletteColorInputs.forEach((input) => {
      input.addEventListener("input", (event) => {
        updatePaletteColor(idx, Number(event.target.dataset.colorIndex), "hex", event.target.value);
        const hexInput = card.querySelector(`input[data-color-field='hex'][data-color-index='${event.target.dataset.colorIndex}']`);
        if (hexInput) hexInput.value = normalizeHex(event.target.value) || "#000000";
        markOptionItemsDirty();
      });
    });

    paletteHexInputs.forEach((input) => {
      input.addEventListener("change", (event) => {
        const normalized = normalizeHex(event.target.value);
        if (!normalized) {
          showToast("Mã màu HEX không hợp lệ", "error");
          event.target.value = getPaletteColors(optionItems[idx])[Number(event.target.dataset.colorIndex)]?.hex || "#000000";
          return;
        }
        updatePaletteColor(idx, Number(event.target.dataset.colorIndex), "hex", normalized);
        event.target.value = normalized;
        const picker = card.querySelector(`input[data-color-field='hex-picker'][data-color-index='${event.target.dataset.colorIndex}']`);
        if (picker) picker.value = normalized;
        markOptionItemsDirty();
      });
    });

    paletteNameInputs.forEach((input) => {
      input.addEventListener("input", (event) => {
        updatePaletteColor(idx, Number(event.target.dataset.colorIndex), "name", event.target.value);
        markOptionItemsDirty();
      });
    });

    if (orderInput) {
      orderInput.addEventListener("change", (event) => {
        const next = Number(event.target.value);
        optionItems[idx].sort_order = Number.isNaN(next) ? idx : next;
        markOptionItemsDirty();
      });
    }

    if (iconInput) {
      iconInput.addEventListener("input", (event) => {
        const metadata = optionItems[idx].metadata && typeof optionItems[idx].metadata === "object"
          ? { ...optionItems[idx].metadata }
          : {};
        if (event.target.value.trim()) metadata.icon = event.target.value.trim();
        else delete metadata.icon;
        optionItems[idx].metadata = Object.keys(metadata).length ? metadata : null;
        markOptionItemsDirty();
      });
    }

    if (metadataInput) {
      metadataInput.addEventListener("change", (event) => handleMetadataChange(event.target.value, idx, metadataInput));
    }

    if (addMaterialItemBtn) {
      addMaterialItemBtn.addEventListener("click", () => {
        const items = getMaterialItems(optionItems[idx]);
        items.push({ name: "", image_url: "" });
        setMaterialItems(optionItems[idx], items);
        renderOptionItems();
        markOptionItemsDirty();
      });
    }

    materialItemNameInputs.forEach((input) => {
      input.addEventListener("input", (event) => {
        updateMaterialItem(idx, Number(event.target.dataset.materialIndex), "name", event.target.value);
        markOptionItemsDirty();
      });
    });

    materialItemUploadInputs.forEach((input) => {
      input.addEventListener("change", (event) => {
        uploadMaterialItemImage(event.target.files?.[0], idx, Number(event.target.dataset.materialIndex), card);
      });
    });

    materialItemDeleteBtns.forEach((button) => {
      button.addEventListener("click", () => {
        const items = getMaterialItems(optionItems[idx]);
        items.splice(Number(button.dataset.materialIndex), 1);
        setMaterialItems(optionItems[idx], items);
        renderOptionItems();
        markOptionItemsDirty();
      });
    });

    deleteBtn.addEventListener("click", () => {
      if (!confirm("Xóa lựa chọn này?")) return;
      optionItems.splice(idx, 1);
      renderOptionItems();
      markOptionItemsDirty();
      const updatedGroup = optionGroups.find((g) => g.slug === activeOptionGroup.slug);
      if (updatedGroup) updatedGroup.items_count = optionItems.length;
      renderOptionGroupList();
    });

    optionItemListEl.appendChild(card);
  });
}

function buildOptionItemForm(item, idx, itemMode, orderBadge) {
  const icon = item.metadata?.icon || item.metadata?.emoji || "";
  const preview = item.image_url ? `<img src="${escapeAttr(item.image_url)}" alt="" loading="lazy" />` : `<span>Không có ảnh</span>`;

  if (itemMode === "simple") {
    return `
      <div class="card-top">
        <h4>${escapeHTML(item.label || "Lựa chọn mới")}</h4>
        <span class="badge">${escapeHTML(orderBadge)}</span>
      </div>
      <div class="option-row-grid simple">
        <div class="form-row">
          <label>Tên hiển thị</label>
          <input type="text" name="label" value="${escapeAttr(item.label || "")}" />
        </div>
        <div class="form-row">
          <label>Giá trị</label>
          <input type="text" name="value" value="${escapeAttr(item.value || "")}" />
        </div>
        <div class="form-row small">
          <label>Thứ tự</label>
          <input type="number" name="sort_order" value="${item.sort_order ?? idx}" />
        </div>
        <button type="button" class="danger-inline" data-action="delete">Xóa</button>
      </div>
    `;
  }

  if (itemMode === "room") {
    return `
      <div class="card-top">
        <h4>${escapeHTML(item.label || "Lựa chọn mới")}</h4>
        <span class="badge">${escapeHTML(orderBadge)}</span>
      </div>
      <div class="option-row-grid room">
        <div class="form-row">
          <label>Tên phòng</label>
          <input type="text" name="label" value="${escapeAttr(item.label || "")}" />
        </div>
        <div class="form-row">
          <label>Giá trị</label>
          <input type="text" name="value" value="${escapeAttr(item.value || "")}" />
        </div>
        <div class="form-row tiny">
          <label>Icon</label>
          <input type="text" name="icon" value="${escapeAttr(icon)}" />
        </div>
        <div class="form-row small">
          <label>Thứ tự</label>
          <input type="number" name="sort_order" value="${item.sort_order ?? idx}" />
        </div>
        <button type="button" class="danger-inline" data-action="delete">Xóa</button>
      </div>
    `;
  }

  if (itemMode === "visual") {
    return `
      <div class="card-top">
        <h4>${escapeHTML(item.label || "Lựa chọn mới")}</h4>
        <span class="badge">${escapeHTML(orderBadge)}</span>
      </div>
      <div class="option-visual-grid">
        <div class="option-image-preview">${preview}</div>
        <div class="option-fields-stack">
          <div class="option-row-grid visual">
            <div class="form-row">
              <label>Tên hiển thị</label>
              <input type="text" name="label" value="${escapeAttr(item.label || "")}" />
            </div>
            <div class="form-row">
              <label>Giá trị</label>
              <input type="text" name="value" value="${escapeAttr(item.value || "")}" />
            </div>
            <div class="form-row small">
              <label>Thứ tự</label>
              <input type="number" name="sort_order" value="${item.sort_order ?? idx}" />
            </div>
          </div>
          ${buildImageUploadControl(item, { showUrl: activeOptionGroup?.slug !== "materials" })}
          <div class="form-row">
            <label>Mô tả</label>
            <input type="text" name="description" value="${escapeAttr(item.description || "")}" />
          </div>
          ${activeOptionGroup?.slug === "materials" ? buildMaterialItemsEditor(item) : ""}
        </div>
        <button type="button" class="danger-inline" data-action="delete">Xóa</button>
      </div>
    `;
  }

  if (itemMode === "palette") {
    return `
      <div class="card-top">
        <h4>${escapeHTML(item.label || "Lựa chọn mới")}</h4>
        <span class="badge">${escapeHTML(orderBadge)}</span>
      </div>
      <div class="option-visual-grid">
        <div class="option-image-preview">${preview}</div>
        <div class="option-fields-stack">
          <div class="option-row-grid visual">
            <div class="form-row">
              <label>Tên hiển thị</label>
              <input type="text" name="label" value="${escapeAttr(item.label || "")}" />
            </div>
            <div class="form-row">
              <label>Giá trị</label>
              <input type="text" name="value" value="${escapeAttr(item.value || "")}" />
            </div>
            <div class="form-row small">
              <label>Thứ tự</label>
              <input type="number" name="sort_order" value="${item.sort_order ?? idx}" />
            </div>
          </div>
          ${buildImageUploadControl(item)}
          ${buildPaletteEditor(item)}
        </div>
        <button type="button" class="danger-inline" data-action="delete">Xóa</button>
      </div>
    `;
  }

  return `
      <div class="card-top">
        <h4>${escapeHTML(item.label || "Lựa chọn mới")}</h4>
        <span class="badge">${escapeHTML(orderBadge)}</span>
      </div>
      <div class="option-row-grid advanced">
        <div class="form-row">
          <label>Tên hiển thị</label>
          <input type="text" name="label" value="${escapeAttr(item.label || "")}" />
        </div>
        <div class="form-row">
          <label>Giá trị</label>
          <input type="text" name="value" value="${escapeAttr(item.value || "")}" />
        </div>
        <div class="form-row small">
          <label>Thứ tự</label>
          <input type="number" name="sort_order" value="${item.sort_order ?? idx}" />
        </div>
      </div>
      <div class="option-item-meta-grid compact">
        ${buildImageUploadControl(item)}
        ${buildPaletteEditor(item)}
      </div>
      <div class="option-item-actions">
        <button type="button" data-action="delete">Xóa lựa chọn</button>
      </div>
    `;
}

function buildPaletteEditor(item) {
  const colors = getPaletteColors(item);
  return `
    <div class="palette-editor">
      <div class="palette-editor-head">
        <label>Bảng màu</label>
        <small>Bắt buộc chọn đủ 4 màu. Mã HEX sẽ được lưu vào database.</small>
      </div>
      <div class="palette-grid">
        ${colors.map((color, colorIdx) => `
          <div class="palette-color-row">
            <input
              type="color"
              data-color-field="hex-picker"
              data-color-index="${colorIdx}"
              value="${escapeAttr(color.hex)}"
              aria-label="Chọn màu ${colorIdx + 1}"
            />
            <input
              type="text"
              class="palette-hex-input"
              data-color-field="hex"
              data-color-index="${colorIdx}"
              value="${escapeAttr(color.hex)}"
              placeholder="#B99A78"
            />
            <input
              type="text"
              data-color-field="name"
              data-color-index="${colorIdx}"
              value="${escapeAttr(color.name)}"
              placeholder="Tên màu ${colorIdx + 1}"
            />
          </div>
        `).join("")}
      </div>
    </div>
  `;
}

function buildImageUploadControl(item, { showUrl = true } = {}) {
  return `
    <div class="form-row image-upload-row">
      <label>Ảnh</label>
      <div class="image-upload-control${showUrl ? "" : " compact"}">
        <label class="upload-btn">
          Chọn file
          <input type="file" name="image_file" accept="image/*" />
        </label>
        ${showUrl ? `<input type="url" name="image_url" value="${escapeAttr(item.image_url || "")}" placeholder="URL Cloudinary sau khi upload" readonly />` : ""}
      </div>
      <small class="upload-status">Upload ảnh từ máy, hệ thống sẽ lưu URL Cloudinary trong database.</small>
    </div>
  `;
}

function buildMaterialItemsEditor(item) {
  const materialItems = getMaterialItems(item);
  return `
    <div class="material-items-editor">
      <div class="material-items-head">
        <div>
          <label>Loại vật liệu</label>
          <small>Thêm các loại nhỏ bên trong lựa chọn này.</small>
        </div>
        <button type="button" class="ghost-btn compact-btn" data-action="add-material-item">+ Thêm loại</button>
      </div>
      <div class="material-item-list">
        ${materialItems.length ? materialItems.map((materialItem, materialIdx) => buildMaterialItemRow(materialItem, materialIdx)).join("") : `
          <div class="material-empty">Chưa có loại vật liệu nào</div>
        `}
      </div>
    </div>
  `;
}

function buildMaterialItemRow(materialItem, materialIdx) {
  const preview = materialItem.image_url
    ? `<img src="${escapeAttr(materialItem.image_url)}" alt="" loading="lazy" />`
    : `<span>Ảnh</span>`;
  return `
    <div class="material-item-row">
      <div class="material-item-preview" data-material-preview="${materialIdx}">${preview}</div>
      <div class="material-item-fields">
        <div class="form-row">
          <label>Tên loại</label>
          <input
            type="text"
            data-material-field="name"
            data-material-index="${materialIdx}"
            value="${escapeAttr(materialItem.name || "")}"
            placeholder="Walnut, Oak..."
          />
        </div>
        <div class="form-row image-upload-row">
          <label>Ảnh loại</label>
          <div class="material-upload-actions">
            <label class="upload-btn">
              Chọn file
              <input
                type="file"
                data-material-field="image-file"
                data-material-index="${materialIdx}"
                accept="image/*"
              />
            </label>
            <button type="button" class="danger-inline" data-action="delete-material-item" data-material-index="${materialIdx}">Xóa loại</button>
          </div>
          <small class="upload-status" data-material-status="${materialIdx}"></small>
        </div>
      </div>
    </div>
  `;
}

async function uploadOptionImage(file, idx, card) {
  if (!file || !activeOptionGroup) return;
  const statusEl = card.querySelector(".upload-status");
  const imageInput = card.querySelector("input[name='image_url']");
  const preview = card.querySelector(".option-image-preview");

  try {
    if (statusEl) statusEl.textContent = "Đang upload lên Cloudinary...";
    const formData = new FormData();
    formData.append("file", file);
    if (optionItems[idx]?.id) formData.append("item_id", optionItems[idx].id);
    const res = await fetch(`${API_BASE}/api/options/${activeOptionGroup.slug}/upload-image`, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || "Upload thất bại");
    }
    const data = await res.json();
    const url = data.image?.url;
    if (!url) throw new Error("Upload không trả về URL ảnh");

    optionItems[idx].image_url = url;
    if (imageInput) imageInput.value = url;
    if (preview) preview.innerHTML = `<img src="${escapeAttr(url)}" alt="" loading="lazy" />`;
    if (data.persisted) {
      if (statusEl) statusEl.textContent = "Đã upload và lưu vào database.";
    } else {
      markOptionItemsDirty();
      if (statusEl) statusEl.textContent = "Đã upload. Bấm Lưu lựa chọn để ghi vào database.";
    }
    showToast("Đã upload ảnh");
  } catch (err) {
    if (statusEl) statusEl.textContent = "Upload thất bại";
    showToast(`Upload ảnh lỗi: ${err.message}`, "error");
  }
}

async function uploadMaterialItemImage(file, itemIdx, materialIdx, card) {
  if (!file || !activeOptionGroup) return;
  const statusEl = card.querySelector(`[data-material-status='${materialIdx}']`);
  const imageInput = card.querySelector(`input[data-material-field='image-url'][data-material-index='${materialIdx}']`);
  const preview = card.querySelector(`[data-material-preview='${materialIdx}']`);

  try {
    if (statusEl) statusEl.textContent = "Đang upload lên Cloudinary...";
    const formData = new FormData();
    formData.append("file", file);
    if (optionItems[itemIdx]?.id) formData.append("item_id", optionItems[itemIdx].id);
    formData.append("material_index", materialIdx);
    const res = await fetch(`${API_BASE}/api/options/${activeOptionGroup.slug}/upload-image`, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || "Upload thất bại");
    }
    const data = await res.json();
    const url = data.image?.url;
    if (!url) throw new Error("Upload không trả về URL ảnh");

    updateMaterialItem(itemIdx, materialIdx, "image_url", url);
    if (imageInput) imageInput.value = url;
    if (preview) preview.innerHTML = `<img src="${escapeAttr(url)}" alt="" loading="lazy" />`;
    if (data.persisted) {
      if (statusEl) statusEl.textContent = "Đã upload và lưu vào database.";
    } else {
      markOptionItemsDirty();
      if (statusEl) statusEl.textContent = "Đã upload. Bấm Lưu lựa chọn để ghi vào database.";
    }
    showToast("Đã upload ảnh loại vật liệu");
  } catch (err) {
    if (statusEl) statusEl.textContent = "Upload thất bại";
    showToast(`Upload ảnh lỗi: ${err.message}`, "error");
  }
}

function getActiveFieldMeta() {
  for (const section of formSections) {
    const field = (section.fields || []).find((entry) => entry.code === activeOptionGroup?.slug);
    if (field) return { section, field };
  }
  return { section: null, field: null };
}

function getItemMode(slug) {
  if (slug === "rooms") return "room";
  if (["styles", "architecture_styles", "interior_styles", "materials"].includes(slug)) return "visual";
  if (slug === "colour_combos") return "palette";
  return "simple";
}

function getItemHint(slug) {
  if (slug === "room_requirements") return "Danh sách này sẽ hiển thị trong phần Yêu cầu đặc biệt của từng phòng được khách chọn.";
  const mode = getItemMode(slug);
  if (mode === "simple") return "Nhóm này chỉ cần Tên hiển thị, Giá trị và Thứ tự.";
  if (mode === "room") return "Phòng chỉ cần tên, giá trị, icon và thứ tự.";
  if (mode === "visual") return "Nhóm này cần thêm ảnh đại diện và mô tả.";
  if (mode === "palette") return "Mỗi lựa chọn có ảnh đại diện và bắt buộc đủ 4 màu.";
  return "Mỗi lựa chọn bắt buộc có đủ 4 màu, gồm tên màu và mã HEX.";
}

function normalizeHex(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  const withHash = raw.startsWith("#") ? raw : `#${raw}`;
  return /^#[0-9a-fA-F]{6}$/.test(withHash) ? withHash.toUpperCase() : "";
}

function getPaletteColors(item) {
  const metadataColors = Array.isArray(item?.metadata?.colors) ? item.metadata.colors : [];
  const colors = metadataColors.slice(0, 4).map((color, idx) => ({
    hex: normalizeHex(color?.hex || color?.value || (idx === 0 ? item?.accent_color : "")) || "#000000",
    name: String(color?.name || "").trim(),
  }));

  if (!colors.length && normalizeHex(item?.accent_color)) {
    colors.push({ hex: normalizeHex(item.accent_color), name: "" });
  }

  while (colors.length < 4) {
    colors.push({ hex: "#000000", name: "" });
  }

  return colors;
}

function setPaletteColors(item, colors) {
  const metadata = item.metadata && typeof item.metadata === "object" && !Array.isArray(item.metadata)
    ? { ...item.metadata }
    : {};
  metadata.colors = colors.map((color) => ({
    hex: normalizeHex(color.hex) || "#000000",
    name: String(color.name || "").trim(),
  }));
  item.metadata = metadata;
  item.accent_color = metadata.colors[0]?.hex || "";
}

function updatePaletteColor(itemIdx, colorIdx, field, value) {
  const item = optionItems[itemIdx];
  if (!item || colorIdx < 0 || colorIdx > 3) return;
  const colors = getPaletteColors(item);
  if (field === "hex") {
    colors[colorIdx].hex = normalizeHex(value) || colors[colorIdx].hex || "#000000";
  } else {
    colors[colorIdx].name = value;
  }
  setPaletteColors(item, colors);
}

function validatePaletteItem(item) {
  const colors = getPaletteColors(item);
  if (colors.length !== 4) return false;
  return colors.every((color) => normalizeHex(color.hex) && color.name.trim());
}

function validateMaterialItems(item) {
  return getMaterialItems(item).every((entry) => entry.name && entry.image_url);
}

function getMaterialItems(item) {
  const rawItems = Array.isArray(item?.metadata?.items)
    ? item.metadata.items
    : Array.isArray(item?.metadata?.variants)
      ? item.metadata.variants
      : [];
  return rawItems.map((entry) => ({
    name: String(entry?.name || entry?.label || "").trim(),
    image_url: String(entry?.image_url || entry?.imageUrl || "").trim(),
  }));
}

function setMaterialItems(item, materialItems) {
  const metadata = item.metadata && typeof item.metadata === "object" && !Array.isArray(item.metadata)
    ? { ...item.metadata }
    : {};
  metadata.items = materialItems.map((entry) => ({
    name: String(entry.name || "").trim(),
    image_url: String(entry.image_url || "").trim(),
  }));
  delete metadata.variants;
  item.metadata = Object.keys(metadata).length ? metadata : null;
}

function updateMaterialItem(itemIdx, materialIdx, field, value) {
  const item = optionItems[itemIdx];
  if (!item || materialIdx < 0) return;
  const materialItems = getMaterialItems(item);
  if (!materialItems[materialIdx]) return;
  materialItems[materialIdx][field] = value;
  setMaterialItems(item, materialItems);
}

function serializeOptionItem(item, idx) {
  const serialized = {
    id: item.id,
    value: item.value,
    label: item.label,
    description: item.description || "",
    image_url: item.image_url || null,
    accent_color: item.accent_color || null,
    metadata: item.metadata || null,
    sort_order: typeof item.sort_order === "number" ? item.sort_order : optionItems.length - idx,
  };

  if (["advanced", "palette"].includes(getItemMode(activeOptionGroup?.slug))) {
    const colors = getPaletteColors(item);
    serialized.accent_color = colors[0]?.hex || null;
    serialized.metadata = {
      ...(item.metadata && typeof item.metadata === "object" && !Array.isArray(item.metadata) ? item.metadata : {}),
      colors,
    };
  }

  if (activeOptionGroup?.slug === "materials") {
    serialized.accent_color = null;
    if (serialized.metadata && typeof serialized.metadata === "object" && !Array.isArray(serialized.metadata)) {
      const materialItems = getMaterialItems(item).filter((entry) => entry.name || entry.image_url);
      const { colors, variants, ...metadataWithoutColors } = serialized.metadata;
      if (materialItems.length) metadataWithoutColors.items = materialItems;
      else delete metadataWithoutColors.items;
      serialized.metadata = Object.keys(metadataWithoutColors).length ? metadataWithoutColors : null;
    }
  }

  return serialized;
}

function escapeHTML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function escapeAttr(value) {
  return escapeHTML(value).replace(/`/g, "&#096;");
}

function handleMetadataChange(value, idx, textarea) {
  const trimmed = value.trim();
  if (!trimmed) {
    optionItems[idx].metadata = null;
    markOptionItemsDirty();
    return;
  }
  try {
    optionItems[idx].metadata = JSON.parse(trimmed);
    markOptionItemsDirty();
  } catch (err) {
    showToast("Metadata JSON không hợp lệ", "error");
    textarea.value = optionItems[idx].metadata ? JSON.stringify(optionItems[idx].metadata, null, 2) : "";
  }
}

function markOptionItemsDirty() {
  optionItemsDirty = true;
  refreshOptionActionsState();
}

function markOptionGroupDirty() {
  optionGroupDirty = true;
  refreshOptionActionsState();
}

function bindOptionGroupInputs() {
  if (optionGroupTitleInput) {
    optionGroupTitleInput.addEventListener("input", (event) => {
      if (!activeOptionGroup) return;
      activeOptionGroup.title = event.target.value;
      markOptionGroupDirty();
      renderOptionGroupList();
    });
  }
  if (optionGroupDescriptionInput) {
    optionGroupDescriptionInput.addEventListener("input", (event) => {
      if (!activeOptionGroup) return;
      activeOptionGroup.description = event.target.value;
      markOptionGroupDirty();
    });
  }
  if (optionGroupMultiSelect) {
    optionGroupMultiSelect.addEventListener("change", (event) => {
      if (!activeOptionGroup) return;
      activeOptionGroup.multi_select = event.target.value === "1";
      const meta = getActiveFieldMeta();
      activeOptionGroup.input_type = deriveGroupInputType(activeOptionGroup, meta.field);
      if (optionEditorTypeEl) optionEditorTypeEl.textContent = activeOptionGroup.input_type;
      markOptionGroupDirty();
    });
  }
}

bindOptionGroupInputs();

function attachModalStyles() {
  const style = document.createElement("style");
  style.textContent = `
    dialog.modal {
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 24px;
      width: min(480px, 90vw);
      background: var(--panel);
      color: var(--text);
    }
    dialog::backdrop {
      background: rgba(0,0,0,0.6);
    }
    dialog form {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    dialog input, dialog textarea {
      border-radius: 10px;
      border: 1px solid var(--border);
      padding: 12px;
      background: rgba(255,255,255,0.04);
      color: var(--text);
      font-family: inherit;
    }
    .modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
    }
    .modal-actions button[value="cancel"] {
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 10px 16px;
      background: transparent;
      color: var(--text);
      cursor: pointer;
    }
  `;
  document.head.appendChild(style);
}

attachModalStyles();

loginForm?.addEventListener("submit", handleLoginSubmit);
logoutBtn?.addEventListener("click", () => {
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
  showLogin();
});

if (isAdminLoggedIn()) {
  showAdminApp();
} else {
  showLogin();
}

// Allow user to change API base quickly via prompt
envChip?.addEventListener("click", () => {
  const next = prompt("API base URL", API_BASE);
  if (!next) return;
  localStorage.setItem("lp_api_base", next);
  location.reload();
});

refreshOptionsBtn?.addEventListener("click", () => loadOptionGroups(activeOptionGroup?.slug));

addOptionGroupBtn?.addEventListener("click", async () => {
  const rawSlug = prompt("Slug nhóm (ví dụ: styles)");
  if (!rawSlug) return;
  const normalizedSlug = rawSlug.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, "-");
  if (!normalizedSlug) return;
  const title = prompt("Tiêu đề hiển thị", rawSlug.trim()) || normalizedSlug;
  try {
    addOptionGroupBtn.disabled = true;
    await fetchJSON("/api/options", {
      method: "POST",
      body: JSON.stringify({ slug: normalizedSlug, title }),
    });
    showToast("Đã tạo nhóm mới");
    await loadOptionGroups(normalizedSlug);
  } catch (err) {
    showToast(`Không tạo được nhóm: ${err.message}`, "error");
  } finally {
    addOptionGroupBtn.disabled = false;
  }
});

saveOptionGroupBtn?.addEventListener("click", async () => {
  if (!activeOptionGroup) return;
  try {
    saveOptionGroupBtn.disabled = true;
    const payload = {
      title: activeOptionGroup.title,
      description: activeOptionGroup.description,
      multi_select: activeOptionGroup.multi_select,
    };
    await fetchJSON(`/api/options/${activeOptionGroup.slug}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    showToast("Đã lưu thông tin nhóm");
    optionGroupDirty = false;
    await loadOptionGroups(activeOptionGroup.slug);
  } catch (err) {
    showToast(`Không lưu được nhóm: ${err.message}`, "error");
  } finally {
    refreshOptionActionsState();
  }
});

addOptionItemBtn?.addEventListener("click", () => {
  if (!activeOptionGroup) return;
  const maxOrder = optionItems.reduce((max, item) => {
    const order = typeof item.sort_order === "number" ? item.sort_order : 0;
    return Math.max(max, order);
  }, -1);
  optionItems.unshift({
    value: `${activeOptionGroup.slug}_${Date.now()}`,
    label: "Lựa chọn mới",
    description: "",
    image_url: "",
    accent_color: "",
    metadata: null,
    sort_order: maxOrder + 1,
  });
  renderOptionItems();
  optionItemListEl?.querySelector(".option-item-card input[name='label']")?.focus();
  const groupEntry = optionGroups.find((g) => g.slug === activeOptionGroup.slug);
  if (groupEntry) groupEntry.items_count = optionItems.length;
  renderOptionGroupList();
  markOptionItemsDirty();
});

saveOptionItemsBtn?.addEventListener("click", async () => {
  if (!activeOptionGroup) return;
  try {
    if (["advanced", "palette"].includes(getItemMode(activeOptionGroup.slug))) {
      const invalidIndex = optionItems.findIndex((item) => !validatePaletteItem(item));
      if (invalidIndex >= 0) {
        showToast(`Lựa chọn #${invalidIndex + 1} cần đủ 4 màu và tên màu`, "error");
        return;
      }
    }
    if (activeOptionGroup.slug === "materials") {
      const invalidIndex = optionItems.findIndex((item) => !validateMaterialItems(item));
      if (invalidIndex >= 0) {
        showToast(`Material #${invalidIndex + 1} có loại thiếu tên hoặc ảnh`, "error");
        return;
      }
    }
    saveOptionItemsBtn.disabled = true;
    const payload = {
      items: optionItems.map((item, idx) => serializeOptionItem(item, idx)),
    };
    const data = await fetchJSON(`/api/options/${activeOptionGroup.slug}/items`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    activeOptionGroup = data.group;
    optionItems = data.items || [];
    optionItemsDirty = false;
    const groupEntry = optionGroups.find((g) => g.slug === activeOptionGroup.slug);
    if (groupEntry) groupEntry.items_count = optionItems.length;
    renderOptionGroupList();
    renderOptionEditor();
    renderOptionItems();
    refreshOptionActionsState();
    showToast("Đã lưu lựa chọn");
  } catch (err) {
    showToast(`Lỗi lưu lựa chọn: ${err.message}`, "error");
  } finally {
    refreshOptionActionsState();
  }
});
