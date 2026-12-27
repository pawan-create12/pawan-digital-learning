
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://xeyojwebwqwsndnijwrh.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_52IutaY8292jux2Ap9_kxA_GJc0Dh6a";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const BUCKET = "study-material";

const $ = id => document.getElementById(id);

let authMode = "login";
let selectedRole = "student";
let currentUser = null;
let currentProfile = null;

$("year").textContent = new Date().getFullYear();

function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  setTimeout(() => $("toast").classList.remove("show"), 4000);
}

function show(view) {
  ["welcomeView", "authView", "dashboardView"].forEach(id => {
    $(id).classList.add("hidden");
  });
  $(view).classList.remove("hidden");
}

function authMessage(message, error = false) {
  $("authMessage").textContent = message;
  $("authMessage").style.color = error ? "#c64e58" : "#26845f";
}

function setAuthMode(mode) {
  authMode = mode;
  $("loginTab").classList.toggle("active", mode === "login");
  $("signupTab").classList.toggle("active", mode === "signup");
  $("nameLabel").classList.toggle("hidden", mode === "login");
  $("authName").required = mode === "signup";
  $("authSubmit").textContent = mode === "login" ? "Login करें" : "अकाउंट बनाएँ";
  $("authTitle").textContent = selectedRole === "admin" ? "Owner Admin Login" : "विद्यार्थी लॉगिन";
  $("authSubtitle").textContent = mode === "login" ? "अपने अकाउंट में प्रवेश करें" : "नया विद्यार्थी अकाउंट बनाएँ";
  authMessage("");
}

function openAuth(role) {
  selectedRole = role;
  setAuthMode("login");
  show("authView");
}

document.querySelectorAll("[data-open]").forEach(btn => {
  btn.addEventListener("click", () => openAuth(btn.dataset.open));
});

$("backHome").addEventListener("click", () => show("welcomeView"));
$("loginTab").addEventListener("click", () => setAuthMode("login"));

$("signupTab").addEventListener("click", () => {
  selectedRole = "student";
  setAuthMode("signup");
});

// LOGIN AND SIGNUP
$("authForm").addEventListener("submit", async event => {
  event.preventDefault();

  const email = $("authEmail").value.trim();
  const password = $("authPassword").value;
  $("authSubmit").disabled = true;

  try {
    if (authMode === "signup") {
      if (selectedRole === "admin") {
        throw new Error("Admin अकाउंट केवल Owner बना सकता है।");
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: $("authName").value.trim() }
        }
      });

      if (error) throw error;

      authMessage(
        data.session
          ? "अकाउंट बन गया।"
          : "अकाउंट बन गया। ईमेल सत्यापन करके Login करें।"
      );

      if (data.session) await loadDashboard(data.user);

    } else {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;
      await loadDashboard(data.user);
    }

  } catch (error) {
    authMessage(error.message || "कुछ गलत हुआ।", true);
  } finally {
    $("authSubmit").disabled = false;
  }
});

// DASHBOARD
async function loadDashboard(user) {
  currentUser = user;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (error) throw error;

  currentProfile = profile;

  $("logoutBtn").classList.remove("hidden");
  $("dashWelcome").textContent =
    `स्वागत है, ${profile.full_name || user.email}`;

  show("dashboardView");

  if (profile.role === "owner_admin") {
    $("dashTitle").textContent = "Admin Dashboard";
    $("roleBadge").textContent = "OWNER ADMIN";
    $("adminPanel").classList.remove("hidden");
    $("studentPanel").classList.add("hidden");

    await loadAdminData();
    await loadAdminMaterials();

  } else {
    $("dashTitle").textContent = "Student Dashboard";
    $("roleBadge").textContent = "STUDENT";
    $("studentPanel").classList.remove("hidden");
    $("adminPanel").classList.add("hidden");
    $("studentName").textContent =
      `नमस्ते, ${profile.full_name || "विद्यार्थी"}!`;

    await loadMyAdmission();
    await loadStudentMaterials();
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

// ADMIN ADMISSION LIST
async function loadAdminData() {
  const { data, error } = await supabase
    .from("admissions")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    toast(error.message);
    return;
  }

  const rows = data || [];

  $("totalAdmissions").textContent = rows.length;
  $("pendingAdmissions").textContent =
    rows.filter(x => x.status === "pending").length;
  $("approvedAdmissions").textContent =
    rows.filter(x => x.status === "approved").length;

  const body = $("admissionRows");

  if (!rows.length) {
    body.innerHTML =
      '<tr><td colspan="5" class="empty">अभी कोई आवेदन नहीं है।</td></tr>';
    return;
  }

  body.innerHTML = rows.map(row => `
    <tr>
      <td><b>${escapeHtml(row.student_name)}</b><br>
      <small>${escapeHtml(row.father_name)}</small></td>
      <td>${escapeHtml(row.mobile)}</td>
      <td>${escapeHtml(row.course)}</td>
      <td><span class="role-badge">${escapeHtml(row.status.toUpperCase())}</span></td>
      <td>
        ${row.status === "pending"
          ? `<button class="action-btn approve" data-status="approved" data-id="${escapeHtml(row.id)}">Approve</button>
             <button class="action-btn reject" data-status="rejected" data-id="${escapeHtml(row.id)}">Reject</button>`
          : "—"}
      </td>
    </tr>
  `).join("");

  body.querySelectorAll("[data-status]").forEach(btn => {
    btn.addEventListener("click", () =>
      updateAdmission(btn.dataset.id, btn.dataset.status)
    );
  });
}

async function updateAdmission(id, status) {
  const { error } = await supabase
    .from("admissions")
    .update({ status })
    .eq("id", id);

  if (error) {
    toast(error.message);
  } else {
    toast("आवेदन की स्थिति अपडेट हो गई।");
    await loadAdminData();
  }
}

$("refreshAdmin").addEventListener("click", loadAdminData);

// STORAGE PUBLIC URL
function getMaterialUrl(filePath) {
  const { data } = supabase.storage
    .from(BUCKET)
    .getPublicUrl(filePath);

  return data.publicUrl;
}

// ADMIN UPLOAD STUDY MATERIAL
$("adminMaterialForm").addEventListener("submit", async event => {
  event.preventDefault();

  const form = event.currentTarget;
  const message = $("materialUploadMessage");
  const submit = form.querySelector('button[type="submit"]');
  const file = $("materialFile").files[0];

  message.style.color = "#c64e58";

  if (!file) {
    message.textContent = "कृपया PDF या Notes फाइल चुनें।";
    return;
  }

  const allowedExtensions = /\.(pdf|doc|docx|ppt|pptx)$/i;

  if (!allowedExtensions.test(file.name)) {
    message.textContent = "केवल PDF, DOC, DOCX, PPT या PPTX फाइल चुनें।";
    return;
  }

  if (file.size > 20 * 1024 * 1024) {
    message.textContent = "फाइल का आकार 20 MB से कम रखें।";
    return;
  }

  if (!currentUser || currentProfile?.role !== "owner_admin") {
    message.textContent = "केवल Admin फाइल अपलोड कर सकता है।";
    return;
  }

  const title = $("materialTitle").value.trim();
  const course = $("materialCourse").value;
  const subject = $("materialSubject").value.trim();
  const description = $("materialDescription").value.trim();

  if (!title || !course || !subject) {
    message.textContent = "कृपया सभी जरूरी जानकारी भरें।";
    return;
  }

  submit.disabled = true;
  message.style.color = "#26845f";
  message.textContent = "फाइल अपलोड हो रही है... कृपया प्रतीक्षा करें।";

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const filePath = `${currentUser.id}/${Date.now()}-${safeName}`;

  try {
    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false
      });

    if (uploadError) {
      throw new Error("Storage Error: " + uploadError.message);
    }

    message.textContent = "फाइल अपलोड हो गई। अब जानकारी सेव हो रही है...";

    const { error: insertError } = await supabase
      .from("study_materials")
      .insert({
        title,
        course,
        subject,
        description,
        file_path: filePath,
        uploaded_by: currentUser.id
      });

    if (insertError) {
      throw new Error("Database Error: " + insertError.message);
    }

    message.style.color = "#26845f";
    message.textContent = "सफलता! सामग्री अपलोड और सेव हो गई है।";

    form.reset();

    await loadAdminMaterials();
    toast("Study Material सफलतापूर्वक अपलोड हो गया।");

  } catch (error) {
    console.error("Study Material Upload Error:", error);

    message.style.color = "#c64e58";
    message.textContent =
      "अपलोड असफल: " + (error.message || "अज्ञात त्रुटि");

  } finally {
    submit.disabled = false;
  }
});

// ADMIN MATERIAL LIST
async function loadAdminMaterials() {
  const box = $("adminMaterialsList");
  box.textContent = "सामग्री लोड हो रही है...";

  const { data, error } = await supabase
    .from("study_materials")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    box.textContent = "लोड करने में समस्या: " + error.message;
    return;
  }

  if (!data?.length) {
    box.textContent = "अभी कोई सामग्री अपलोड नहीं हुई है।";
    return;
  }

  box.innerHTML = data.map(item => `
    <div class="material-item">
      <h3>${escapeHtml(item.title)}</h3>
      <p>${escapeHtml(item.course)} • ${escapeHtml(item.subject)}</p>
      <p>${escapeHtml(item.description)}</p>
      <a href="${escapeHtml(getMaterialUrl(item.file_path))}"
         target="_blank" rel="noopener">PDF खोलें / डाउनलोड करें</a>
    </div>
  `).join("");
}

$("refreshMaterials").addEventListener("click", loadAdminMaterials);

// STUDENT MATERIAL LIST
async function loadStudentMaterials() {
  const box = $("studentMaterialsList");
  box.textContent = "Study Material लोड हो रहा है...";

  const { data, error } = await supabase
    .from("study_materials")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    box.textContent = "लोड करने में समस्या: " + error.message;
    return;
  }

  if (!data?.length) {
    box.textContent = "अभी कोई Study Material उपलब्ध नहीं है।";
    return;
  }

  box.innerHTML = data.map(item => `
    <div class="material-item">
      <h3>📘 ${escapeHtml(item.title)}</h3>
      <p>कक्षा: ${escapeHtml(item.course)}</p>
      <p>विषय: ${escapeHtml(item.subject)}</p>
      <p>${escapeHtml(item.description)}</p>
      <a href="${escapeHtml(getMaterialUrl(item.file_path))}"
         target="_blank" rel="noopener">PDF पढ़ें / डाउनलोड करें →</a>
    </div>
  `).join("");
}

$("refreshStudentMaterials").addEventListener("click", loadStudentMaterials);

// STUDENT ADMISSION FORM
$("admissionForm").addEventListener("submit", async event => {
  event.preventDefault();

  const form = event.currentTarget;
  const formData = new FormData(form);
  const payload = Object.fromEntries(formData.entries());

  payload.student_id = currentUser.id;
  payload.status = "pending";

  const message = $("admissionMessage");
  const submit = form.querySelector('button[type="submit"]');

  submit.disabled = true;
  message.textContent = "आवेदन जमा हो रहा है...";

  try {
    const { error } = await supabase
      .from("admissions")
      .insert(payload);

    if (error) throw error;

    message.style.color = "#26845f";
    message.textContent = "आपका आवेदन सफलतापूर्वक जमा हो गया है।";

    form.reset();
    await loadMyAdmission();

  } catch (error) {
    message.style.color = "#c64e58";
    message.textContent = error.message || "आवेदन जमा नहीं हो पाया।";
  } finally {
    submit.disabled = false;
  }
});

// STUDENT ADMISSION STATUS
async function loadMyAdmission() {
  const { data, error } = await supabase
    .from("admissions")
    .select("*")
    .eq("student_id", currentUser.id)
    .order("created_at", { ascending: false })
    .limit(1);

  if (error) {
    $("myAdmission").textContent = error.message;
    return;
  }

  if (!data?.length) {
    $("myAdmission").textContent =
      "अभी कोई आवेदन जमा नहीं किया गया है।";
    return;
  }

  const item = data[0];

  $("myAdmission").innerHTML = `
    <b>${escapeHtml(item.student_name)}</b> —
    ${escapeHtml(item.course)}
    <br><br>
    आवेदन की स्थिति:
    <span class="role-badge">${escapeHtml(item.status.toUpperCase())}</span>
  `;
}

// LOGOUT
$("logoutBtn").addEventListener("click", async () => {
  await supabase.auth.signOut();
  currentUser = null;
  currentProfile = null;
  $("logoutBtn").classList.add("hidden");
  show("welcomeView");
});

// SESSION CHECK
supabase.auth.getSession().then(({ data, error }) => {
  if (error) {
    toast(error.message);
    return;
  }

  if (data.session) {
    loadDashboard(data.session.user).catch(error => {
      toast("Dashboard Error: " + error.message);
    });
  }
});

supabase.auth.onAuthStateChange((_event, session) => {
  if (!session) {
    currentUser = null;
    currentProfile = null;
    $("logoutBtn").classList.add("hidden");
  }
});

// SERVICE WORKER
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(console.warn);
  });
}
