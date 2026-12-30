
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://xeyojwebwqwsndnijwrh.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_52IutaY8292jux2Ap9_kxA_GJ0cDh6a";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const BUCKET = "study-material";

const $ = id => document.getElementById(id);

let authMode = "login";
let selectedRole = "student";
let currentUser = null;
let currentProfile = null;
let studentMaterials = [];
let currentAdmission = null;
let studentCourseHistory = [];

$("year").textContent = new Date().getFullYear();

// GENERAL FUNCTIONS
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

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

// AUTH
function setAuthMode(mode) {
  authMode = mode;
  $("loginTab").classList.toggle("active", mode === "login");
  $("signupTab").classList.toggle("active", mode === "signup");
  $("nameLabel").classList.toggle("hidden", mode === "login");
  $("authName").required = mode === "signup";
  $("authSubmit").textContent =
    mode === "login" ? "Login करें" : "अकाउंट बनाएँ";
  $("authTitle").textContent =
    selectedRole === "admin" ? "Owner Admin Login" : "विद्यार्थी लॉगिन";
  $("authSubtitle").textContent =
    mode === "login"
      ? "अपने अकाउंट में प्रवेश करें"
      : "नया विद्यार्थी अकाउंट बनाएँ";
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

// SUBJECT LISTS
const subjectLists = {
  "कक्षा 9": ["गणित", "विज्ञान", "अंग्रेजी"],
  "कक्षा 10": ["गणित", "विज्ञान", "अंग्रेजी"],
  "कक्षा 11": ["भौतिक विज्ञान", "रसायन विज्ञान", "गणित", "अंग्रेजी"],
  "कक्षा 12": ["भौतिक विज्ञान", "रसायन विज्ञान", "गणित", "अंग्रेजी"],

  "CTET Paper-I": [
    "बाल विकास एवं शिक्षाशास्त्र (CDP)",
    "भाषा-I: हिंदी",
    "भाषा-I: अंग्रेजी",
    "भाषा-I: संस्कृत",
    "भाषा-II: हिंदी",
    "भाषा-II: अंग्रेजी",
    "भाषा-II: संस्कृत",
    "गणित",
    "पर्यावरण अध्ययन (EVS)"
  ],

  "CTET Paper-II": [
    "बाल विकास एवं शिक्षाशास्त्र (CDP)",
    "भाषा-I: हिंदी",
    "भाषा-I: अंग्रेजी",
    "भाषा-I: संस्कृत",
    "भाषा-II: हिंदी",
    "भाषा-II: अंग्रेजी",
    "भाषा-II: संस्कृत",
    "गणित एवं विज्ञान",
    "सामाजिक अध्ययन / सामाजिक विज्ञान"
  ],

  "UPTET Paper-I": [
    "बाल विकास एवं शिक्षाशास्त्र (CDP)",
    "भाषा-I: हिंदी",
    "भाषा-I: अंग्रेजी",
    "भाषा-I: संस्कृत",
    "भाषा-II: हिंदी",
    "भाषा-II: अंग्रेजी",
    "भाषा-II: संस्कृत",
    "गणित",
    "पर्यावरण अध्ययन (EVS)"
  ],

  "UPTET Paper-II": [
    "बाल विकास एवं शिक्षाशास्त्र (CDP)",
    "भाषा-I: हिंदी",
    "भाषा-I: अंग्रेजी",
    "भाषा-I: संस्कृत",
    "भाषा-II: हिंदी",
    "भाषा-II: अंग्रेजी",
    "भाषा-II: संस्कृत",
    "गणित एवं विज्ञान",
    "सामाजिक अध्ययन / सामाजिक विज्ञान"
  ],

  "अन्य प्रतियोगी परीक्षा": [
    "सामान्य अध्ययन", "हिंदी", "अंग्रेजी",
    "गणित", "विज्ञान", "अन्य"
  ]
};

function fillSubjectDropdown(select, course, placeholder) {
  const subjects = subjectLists[course] || [];
  select.innerHTML = `<option value="">${placeholder}</option>`;

  subjects.forEach(subject => {
    const option = document.createElement("option");
    option.value = subject;
    option.textContent = subject;
    select.appendChild(option);
  });
}

// ADMIN SUBJECT DROPDOWN
function updateSubjectOptions() {
  fillSubjectDropdown(
    $("materialSubject"),
    $("materialCourse").value,
    "विषय चुनें"
  );
}

$("materialCourse").addEventListener("change", updateSubjectOptions);

// STUDENT SUBJECT DROPDOWN
$("studentSubject").addEventListener("change", () => {
  renderStudentMaterials().catch(error => {
    toast("सामग्री लोड नहीं हुई: " + error.message);
  });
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

    createAdminExtraSections();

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
    await loadStudentHistory();
  }
}

// ADMIN EXTRA SECTIONS
function createAdminExtraSections() {
  if ($("rejectedRecordsPanel")) return;

  const rejected = document.createElement("div");
  rejected.className = "panel";
  rejected.id = "rejectedRecordsPanel";
  rejected.innerHTML = `
    <div class="panel-head">
      <div>
        <h2>Rejected Applications</h2>
        <p>अस्वीकृत आवेदन का अलग रिकॉर्ड।</p>
      </div>
      <button id="refreshRejected" class="btn btn-outline btn-sm">
        ↻ Refresh
      </button>
    </div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>विद्यार्थी</th>
            <th>मोबाइल</th>
            <th>कक्षा</th>
            <th>स्थिति</th>
          </tr>
        </thead>
        <tbody id="rejectedRows"></tbody>
      </table>
    </div>
  `;

  const history = document.createElement("div");
  history.className = "panel";
  history.id = "adminHistoryPanel";
  history.innerHTML = `
    <div class="panel-head">
      <div>
        <h2>Student Promotion History</h2>
        <p>विद्यार्थियों की पुरानी और नई कक्षा का रिकॉर्ड।</p>
      </div>
      <button id="refreshHistory" class="btn btn-outline btn-sm">
        ↻ Refresh
      </button>
    </div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>विद्यार्थी</th>
            <th>पुरानी कक्षा</th>
            <th>नई कक्षा</th>
            <th>तारीख</th>
            <th>टिप्पणी</th>
          </tr>
        </thead>
        <tbody id="adminHistoryRows"></tbody>
      </table>
    </div>
  `;

  const admissionPanel = $("admissionRows").closest(".panel");
  admissionPanel.after(rejected);
  rejected.after(history);

  $("refreshRejected").addEventListener("click", loadRejectedRecords);
  $("refreshHistory").addEventListener("click", loadAdminHistory);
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
  const activeRows = rows.filter(x => x.status !== "rejected");

  $("totalAdmissions").textContent = rows.length;
  $("pendingAdmissions").textContent =
    rows.filter(x => x.status === "pending").length;
  $("approvedAdmissions").textContent =
    rows.filter(x => x.status === "approved").length;

  const studentIds = [...new Set(activeRows.map(x => x.student_id))];
  let profileMap = {};

  if (studentIds.length) {
    const { data: profiles, error: profileError } = await supabase
      .from("profiles")
      .select("id,current_course")
      .in("id", studentIds);

    if (profileError) {
      toast("Profile Error: " + profileError.message);
      return;
    }

    (profiles || []).forEach(p => {
      profileMap[p.id] = p.current_course;
    });
  }

  const body = $("admissionRows");

  if (!activeRows.length) {
    body.innerHTML =
      '<tr><td colspan="5" class="empty">अभी कोई सक्रिय आवेदन नहीं है।</td></tr>';
  } else {
    body.innerHTML = activeRows.map(row => {
      const course = profileMap[row.student_id] || row.course;

      return `
        <tr>
          <td>
            <b>${escapeHtml(row.student_name)}</b><br>
            <small>${escapeHtml(row.father_name)}</small>
          </td>
          <td>${escapeHtml(row.mobile)}</td>
          <td>${escapeHtml(course)}</td>
          <td>
            <span class="role-badge">
              ${escapeHtml(row.status.toUpperCase())}
            </span>
          </td>
          <td>
            ${row.status === "pending"
              ? `<button class="action-btn approve"
                   data-status="approved"
                   data-id="${escapeHtml(row.id)}">Approve</button>
                 <button class="action-btn reject"
                   data-status="rejected"
                   data-id="${escapeHtml(row.id)}">Reject</button>`
              : `<button class="action-btn approve"
                   data-promote="${escapeHtml(row.student_id)}"
                   data-course="${escapeHtml(course)}">Promote</button>`
            }
          </td>
        </tr>
      `;
    }).join("");
  }

  body.querySelectorAll("[data-status]").forEach(btn => {
    btn.addEventListener("click", () =>
      updateAdmission(btn.dataset.id, btn.dataset.status)
    );
  });

  body.querySelectorAll("[data-promote]").forEach(btn => {
    btn.addEventListener("click", () =>
      promoteStudent(btn.dataset.promote, btn.dataset.course)
    );
  });

  await loadRejectedRecords();
  await loadAdminHistory();
}

// APPROVE / REJECT ADMISSION
async function updateAdmission(id, status) {
  const { data: admission, error: fetchError } = await supabase
    .from("admissions")
    .select("student_id,course")
    .eq("id", id)
    .single();

  if (fetchError) {
    toast(fetchError.message);
    return;
  }

  const { error } = await supabase
    .from("admissions")
    .update({ status })
    .eq("id", id);

  if (error) {
    toast(error.message);
    return;
  }

  if (status === "approved") {
    const { error: profileError } = await supabase
      .from("profiles")
      .update({ current_course: admission.course })
      .eq("id", admission.student_id);

    if (profileError) {
      toast("Admission Approved, लेकिन Current Class अपडेट नहीं हुई: " +
        profileError.message);
      await loadAdminData();
      return;
    }
  }

  toast("आवेदन की स्थिति अपडेट हो गई।");
  await loadAdminData();
}

$("refreshAdmin").addEventListener("click", loadAdminData);

// REJECTED RECORDS
async function loadRejectedRecords() {
  const body = $("rejectedRows");
  if (!body) return;

  body.innerHTML =
    '<tr><td colspan="4">रिकॉर्ड लोड हो रहे हैं...</td></tr>';

  const { data, error } = await supabase
    .from("admissions")
    .select("*")
    .eq("status", "rejected")
    .order("created_at", { ascending: false });

  if (error) {
    body.innerHTML =
      `<tr><td colspan="4">${escapeHtml(error.message)}</td></tr>`;
    return;
  }

  if (!data?.length) {
    body.innerHTML =
      '<tr><td colspan="4" class="empty">अभी कोई Rejected आवेदन नहीं है।</td></tr>';
    return;
  }

  body.innerHTML = data.map(row => `
    <tr>
      <td>
        <b>${escapeHtml(row.student_name)}</b><br>
        <small>${escapeHtml(row.father_name)}</small>
      </td>
      <td>${escapeHtml(row.mobile)}</td>
      <td>${escapeHtml(row.course)}</td>
      <td><span class="role-badge">REJECTED</span></td>
    </tr>
  `).join("");
}

// PROMOTION
async function promoteStudent(studentId, oldCourse) {
  const courseOptions = [
    "कक्षा 9",
    "कक्षा 10",
    "कक्षा 11",
    "कक्षा 12"
  ];

  const nextCourse = courseOptions[
    courseOptions.indexOf(oldCourse) + 1
  ];

  const suggested = nextCourse || "";

  const newCourse = prompt(
    `वर्तमान कक्षा: ${oldCourse}\nनई कक्षा लिखें:\n` +
    courseOptions.join(", "),
    suggested
  );

  if (!newCourse) return;

  if (!courseOptions.includes(newCourse)) {
    toast("कृपया सही कक्षा चुनें।");
    return;
  }

  if (newCourse === oldCourse) {
    toast("विद्यार्थी पहले से इसी कक्षा में है।");
    return;
  }

  const notes = prompt("प्रमोशन के बारे में टिप्पणी (वैकल्पिक):") || "";

  const { error } = await supabase.rpc("promote_student", {
    p_student_id: studentId,
    p_new_course: newCourse,
    p_notes: notes
  });

  if (error) {
    toast("Promotion Error: " + error.message);
    return;
  }

  toast("विद्यार्थी की कक्षा सफलतापूर्वक Promote हो गई।");
  await loadAdminData();
}

// ADMIN PROMOTION HISTORY
async function loadAdminHistory() {
  const body = $("adminHistoryRows");
  if (!body) return;

  const { data, error } = await supabase
    .from("student_course_history")
    .select("*")
    .order("promoted_at", { ascending: false });

  if (error) {
    body.innerHTML =
      `<tr><td colspan="5">${escapeHtml(error.message)}</td></tr>`;
    return;
  }

  if (!data?.length) {
    body.innerHTML =
      '<tr><td colspan="5" class="empty">अभी कोई Promotion History नहीं है।</td></tr>';
    return;
  }

  const ids = [...new Set(data.map(x => x.student_id))];
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id,full_name")
    .in("id", ids);

  const nameMap = {};
  (profiles || []).forEach(p => {
    nameMap[p.id] = p.full_name || "विद्यार्थी";
  });

  body.innerHTML = data.map(row => `
    <tr>
      <td>${escapeHtml(nameMap[row.student_id] || "विद्यार्थी")}</td>
      <td>${escapeHtml(row.previous_course || "—")}</td>
      <td>${escapeHtml(row.new_course)}</td>
      <td>${new Date(row.promoted_at).toLocaleDateString("hi-IN")}</td>
      <td>${escapeHtml(row.notes || "—")}</td>
    </tr>
  `).join("");
}

// SECURE STORAGE URL — 5 MINUTES
async function getMaterialUrl(filePath) {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(filePath, 300);

  if (error) throw error;

  return data.signedUrl;
}

// MATERIAL CARD
async function materialCard(item) {
  const typeLabel =
    item.material_type === "test" ? "📝 TEST" : "📘 NOTES";

  const fileUrl = await getMaterialUrl(item.file_path);

  return `
    <div class="material-item">
      <h3>${typeLabel} — ${escapeHtml(item.title)}</h3>
      <p>${escapeHtml(item.course)} • ${escapeHtml(item.subject)}</p>
      <p>${escapeHtml(item.description || "")}</p>
      <a href="${escapeHtml(fileUrl)}"
         target="_blank" rel="noopener">
         PDF खोलें / डाउनलोड करें →
      </a>
    </div>
  `;
}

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

  const notes = data.filter(item => item.material_type !== "test");
  const tests = data.filter(item => item.material_type === "test");

  try {
    const notesHtml = await Promise.all(notes.map(materialCard));
    const testsHtml = await Promise.all(tests.map(materialCard));

    box.innerHTML = `
      <h3>📘 सभी Notes</h3>
      ${notes.length
        ? notesHtml.join("")
        : "<p>अभी कोई Notes नहीं है।</p>"}
      <hr>
      <h3>📝 सभी Tests</h3>
      ${tests.length
        ? testsHtml.join("")
        : "<p>अभी कोई Test नहीं है।</p>"}
    `;
  } catch (error) {
    box.textContent = "PDF लिंक बनाने में समस्या: " + error.message;
  }
}

$("refreshMaterials").addEventListener("click", loadAdminMaterials);

// ADMIN UPLOAD MATERIAL
$("adminMaterialForm").addEventListener("submit", async event => {
  event.preventDefault();

  const form = event.currentTarget;
  const message = $("materialUploadMessage");
  const submit = form.querySelector('button[type="submit"]');
  const file = $("materialFile").files[0];

  message.style.color = "#c64e58";

  if (!file) {
    message.textContent = "कृपया फाइल चुनें।";
    return;
  }

  if (!/\.(pdf|doc|docx|ppt|pptx)$/i.test(file.name)) {
    message.textContent =
      "केवल PDF, DOC, DOCX, PPT या PPTX फाइल चुनें।";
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
  const material_type = $("materialType").value;
  const course = $("materialCourse").value;
  const subject = $("materialSubject").value;
  const description = $("materialDescription").value.trim();

  if (!title || !material_type || !course || !subject) {
    message.textContent = "कृपया सभी जरूरी जानकारी भरें।";
    return;
  }

  submit.disabled = true;
  message.style.color = "#26845f";
  message.textContent = "फाइल अपलोड हो रही है...";

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const filePath = `${currentUser.id}/${Date.now()}-${safeName}`;

  let uploaded = false;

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

    uploaded = true;

    const { error: insertError } = await supabase
      .from("study_materials")
      .insert({
        title,
        material_type,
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
    message.textContent = "सफलता! सामग्री अपलोड हो गई।";

    form.reset();
    $("materialSubject").innerHTML =
      '<option value="">पहले कक्षा / कोर्स चुनें</option>';

    await loadAdminMaterials();
    toast("Study Material सफलतापूर्वक अपलोड हो गया।");

  } catch (error) {
    console.error("Material Upload Error:", error);

    if (uploaded) {
      console.warn("फाइल Storage में अपलोड हो चुकी है; Database में जाँच करें।");
    }

    message.style.color = "#c64e58";
    message.textContent = "अपलोड असफल: " + error.message;

  } finally {
    submit.disabled = false;
  }
});

// STUDENT ADMISSION STATUS AND FORM VISIBILITY
async function loadMyAdmission() {
  const { data, error } = await supabase
    .from("admissions")
    .select("*")
    .eq("student_id", currentUser.id)
    .order("created_at", { ascending: false });

  if (error) {
    $("myAdmission").textContent = error.message;
    return;
  }

  const records = data || [];
  const approved = records.find(x => x.status === "approved");
  const latest = records[0] || null;

  currentAdmission = approved || latest;

  const formPanel = $("admissionForm").closest(".admission-panel");

  if (approved) {
    formPanel.classList.add("hidden");

    $("myAdmission").innerHTML = `
      <b>${escapeHtml(approved.student_name)}</b>
      <br><br>
      Admission Status:
      <span class="role-badge">APPROVED</span>
      <br><br>
      आपकी वर्तमान कक्षा:
      <b>${escapeHtml(currentProfile.current_course || approved.course)}</b>
      <p>आपका एडमिशन स्वीकृत है। अब आप अपनी कक्षा की अध्ययन सामग्री देख सकते हैं।</p>
    `;

  } else {
    formPanel.classList.remove("hidden");

    if (!latest) {
      $("myAdmission").textContent =
        "अभी कोई आवेदन जमा नहीं किया गया है।";
    } else {
      $("myAdmission").innerHTML = `
        <b>${escapeHtml(latest.student_name)}</b> —
        ${escapeHtml(latest.course)}
        <br><br>
        आवेदन की स्थिति:
        <span class="role-badge">
          ${escapeHtml(latest.status.toUpperCase())}
        </span>
      `;
    }
  }
}

// STUDENT MATERIALS: ONLY APPROVED CURRENT COURSE
async function loadStudentMaterials() {
  const notesBox = $("studentNotesList");
  const testsBox = $("studentTestsList");
  const courseSelect = $("studentCourse");
  const subjectSelect = $("studentSubject");

  notesBox.textContent = "Notes लोड हो रहे हैं...";
  testsBox.textContent = "Tests लोड हो रहे हैं...";

  const approvedCourse = currentProfile?.current_course;

  courseSelect.innerHTML = "";
  subjectSelect.innerHTML = '<option value="">पहले विषय चुनें</option>';
  subjectSelect.disabled = true;

  if (!approvedCourse) {
    studentMaterials = [];

    courseSelect.innerHTML =
      '<option value="">अभी कोई Approved कक्षा नहीं है</option>';

    notesBox.textContent =
      "आपका एडमिशन स्वीकृत होने के बाद यहाँ अध्ययन सामग्री दिखाई देगी।";
    testsBox.textContent =
      "आपका एडमिशन स्वीकृत होने के बाद यहाँ टेस्ट दिखाई देंगे।";
    return;
  }

  const courseOption = document.createElement("option");
  courseOption.value = approvedCourse;
  courseOption.textContent = approvedCourse;
  courseSelect.appendChild(courseOption);
  courseSelect.value = approvedCourse;

  fillSubjectDropdown(
    subjectSelect,
    approvedCourse,
    "विषय चुनें"
  );

  subjectSelect.disabled = false;

  const { data, error } = await supabase
    .from("study_materials")
    .select("*")
    .eq("course", approvedCourse)
    .order("created_at", { ascending: false });

  if (error) {
    notesBox.textContent = "लोड करने में समस्या: " + error.message;
    testsBox.textContent = "लोड करने में समस्या: " + error.message;
    return;
  }

  studentMaterials = data || [];

  notesBox.textContent = "अब अपना विषय चुनें।";
  testsBox.textContent = "अब अपना विषय चुनें।";
}

// FILTER AND DISPLAY SELECTED SUBJECT MATERIAL
async function renderStudentMaterials() {
  const course = currentProfile?.current_course;
  const subject = $("studentSubject").value;

  const notesBox = $("studentNotesList");
  const testsBox = $("studentTestsList");

  if (!course || !subject) {
    notesBox.textContent = "अपना विषय चुनें।";
    testsBox.textContent = "अपना विषय चुनें।";
    return;
  }

  const selected = studentMaterials.filter(item =>
    item.course === course && item.subject === subject
  );

  const notes = selected.filter(
    item => item.material_type !== "test"
  );

  const tests = selected.filter(
    item => item.material_type === "test"
  );

  notesBox.textContent = "Notes लोड हो रहे हैं...";
  testsBox.textContent = "Tests लोड हो रहे हैं...";

  try {
    const notesHtml = await Promise.all(notes.map(materialCard));
    const testsHtml = await Promise.all(tests.map(materialCard));

    notesBox.innerHTML = notes.length
      ? notesHtml.join("")
      : "इस विषय के Notes अभी उपलब्ध नहीं हैं।";

    testsBox.innerHTML = tests.length
      ? testsHtml.join("")
      : "इस विषय के Tests अभी उपलब्ध नहीं हैं।";

  } catch (error) {
    notesBox.textContent = "Notes लोड नहीं हुए: " + error.message;
    testsBox.textContent = "Tests लोड नहीं हुए: " + error.message;
  }
}

// STUDENT PROMOTION HISTORY
async function loadStudentHistory() {
  const { data, error } = await supabase
    .from("student_course_history")
    .select("*")
    .eq("student_id", currentUser.id)
    .order("promoted_at", { ascending: false });

  if (error) {
    console.warn("History load:", error.message);
    return;
  }

  studentCourseHistory = data || [];

  let box = $("studentCourseHistory");

  if (!box) {
    box = document.createElement("div");
    box.id = "studentCourseHistory";
    box.className = "panel";
    box.innerHTML = `
      <h2>📋 मेरी कक्षा का इतिहास</h2>
      <div id="studentHistoryList"></div>
    `;
    $("studentPanel").appendChild(box);
  }

  const list = $("studentHistoryList");

  if (!studentCourseHistory.length) {
    list.textContent = "अभी कोई Promotion History नहीं है।";
    return;
  }

  list.innerHTML = studentCourseHistory.map(row => `
    <div class="material-item">
      <b>${escapeHtml(row.previous_course || "—")} → ${escapeHtml(row.new_course)}</b>
      <p>तारीख: ${new Date(row.promoted_at).toLocaleDateString("hi-IN")}</p>
      <p>${escapeHtml(row.notes || "")}</p>
    </div>
  `).join("");
}

// STUDENT ADMISSION FORM SUBMIT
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
    const { data: oldRecords, error: checkError } = await supabase
      .from("admissions")
      .select("id,status")
      .eq("student_id", currentUser.id);

    if (checkError) throw checkError;

    if ((oldRecords || []).some(x => x.status === "approved")) {
      throw new Error("आपका एडमिशन पहले से Approved है।");
    }

    const { error } = await supabase
      .from("admissions")
      .insert(payload);

    if (error) throw error;

    message.style.color = "#26845f";
    message.textContent =
      "आपका आवेदन सफलतापूर्वक जमा हो गया है।";

    form.reset();
    await loadMyAdmission();

  } catch (error) {
    message.style.color = "#c64e58";
    message.textContent =
      error.message || "आवेदन जमा नहीं हो पाया।";

  } finally {
    submit.disabled = false;
  }
});

// LOGOUT
$("logoutBtn").addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    toast(error.message);
    return;
  }

  currentUser = null;
  currentProfile = null;
  currentAdmission = null;
  studentMaterials = [];
  studentCourseHistory = [];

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
    currentAdmission = null;
    studentMaterials = [];
    studentCourseHistory = [];
    $("logoutBtn").classList.add("hidden");
  }
});

// SERVICE WORKER
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(console.warn);
  });
}
