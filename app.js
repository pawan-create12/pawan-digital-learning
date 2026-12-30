import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://xeyojwebwqwsndnijwrh.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_52IutaY8292jux2Ap9_kxA_GJ0cDh6a";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const BUCKET = "study-material";
const UPI_ID = "7318149172@ybl";
const UPI_NAME = "Pawan Digital Learning";

const $ = id => document.getElementById(id);

let authMode = "login";
let selectedRole = "student";
let currentUser = null;
let currentProfile = null;
let studentMaterials = [];
let currentAdmission = null;
let studentCourseHistory = [];
let activeCoupon = null;
let payableAmount = 100;
let discountAmount = 0;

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
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  }[c]));
}

function paymentLabel(status) {
  return ({
    not_submitted: "भुगतान जमा नहीं",
    submitted: "जाँच लंबित",
    verified: "Verified",
    rejected: "Payment Rejected"
  })[status] || status || "Unknown";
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
    mode === "login" ? "अपने अकाउंट में प्रवेश करें" : "नया विद्यार्थी अकाउंट बनाएँ";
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
        options: { data: { full_name: $("authName").value.trim() } }
      });

      if (error) throw error;

      authMessage(
        data.session ? "अकाउंट बन गया।" :
        "अकाउंट बन गया। ईमेल सत्यापन करके Login करें।"
      );

      if (data.session) await loadDashboard(data.user);

    } else {
      const { data, error } = await supabase.auth.signInWithPassword({
        email, password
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
    "बाल विकास एवं शिक्षाशास्त्र (CDP)", "भाषा-I: हिंदी",
    "भाषा-I: अंग्रेजी", "भाषा-I: संस्कृत", "भाषा-II: हिंदी",
    "भाषा-II: अंग्रेजी", "भाषा-II: संस्कृत", "गणित",
    "पर्यावरण अध्ययन (EVS)"
  ],
  "CTET Paper-II": [
    "बाल विकास एवं शिक्षाशास्त्र (CDP)", "भाषा-I: हिंदी",
    "भाषा-I: अंग्रेजी", "भाषा-I: संस्कृत", "भाषा-II: हिंदी",
    "भाषा-II: अंग्रेजी", "भाषा-II: संस्कृत", "गणित एवं विज्ञान",
    "सामाजिक अध्ययन / सामाजिक विज्ञान"
  ],
  "UPTET Paper-I": [
    "बाल विकास एवं शिक्षाशास्त्र (CDP)", "भाषा-I: हिंदी",
    "भाषा-I: अंग्रेजी", "भाषा-I: संस्कृत", "भाषा-II: हिंदी",
    "भाषा-II: अंग्रेजी", "भाषा-II: संस्कृत", "गणित",
    "पर्यावरण अध्ययन (EVS)"
  ],
  "UPTET Paper-II": [
    "बाल विकास एवं शिक्षाशास्त्र (CDP)", "भाषा-I: हिंदी",
    "भाषा-I: अंग्रेजी", "भाषा-I: संस्कृत", "भाषा-II: हिंदी",
    "भाषा-II: अंग्रेजी", "भाषा-II: संस्कृत", "गणित एवं विज्ञान",
    "सामाजिक अध्ययन / सामाजिक विज्ञान"
  ],
  "अन्य प्रतियोगी परीक्षा": [
    "सामान्य अध्ययन", "हिंदी", "अंग्रेजी", "गणित", "विज्ञान", "अन्य"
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

function updateSubjectOptions() {
  fillSubjectDropdown($("materialSubject"), $("materialCourse").value, "विषय चुनें");
}

$("materialCourse").addEventListener("change", updateSubjectOptions);

$("studentSubject").addEventListener("change", () => {
  renderStudentMaterials().catch(error => toast("सामग्री लोड नहीं हुई: " + error.message));
});

// DASHBOARD
async function loadDashboard(user) {
  currentUser = user;

  const { data: profile, error } = await supabase
    .from("profiles").select("*").eq("id", user.id).single();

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
    await loadAdminCoupons();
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
      <div><h2>Rejected Applications</h2><p>अस्वीकृत आवेदन का अलग रिकॉर्ड।</p></div>
      <button id="refreshRejected" class="btn btn-outline btn-sm">↻ Refresh</button>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>विद्यार्थी</th><th>मोबाइल</th><th>कक्षा</th><th>स्थिति</th></tr></thead>
        <tbody id="rejectedRows"></tbody>
      </table>
    </div>`;

  const history = document.createElement("div");
  history.className = "panel";
  history.id = "adminHistoryPanel";
  history.innerHTML = `
    <div class="panel-head">
      <div><h2>Student Promotion History</h2><p>विद्यार्थियों की पुरानी और नई कक्षा का रिकॉर्ड।</p></div>
      <button id="refreshHistory" class="btn btn-outline btn-sm">↻ Refresh</button>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>विद्यार्थी</th><th>पुरानी कक्षा</th><th>नई कक्षा</th><th>तारीख</th><th>टिप्पणी</th></tr></thead>
        <tbody id="adminHistoryRows"></tbody>
      </table>
    </div>`;

  const admissionPanel = $("admissionRows").closest(".panel");
  admissionPanel.after(rejected);
  rejected.after(history);

  $("refreshRejected").addEventListener("click", loadRejectedRecords);
  $("refreshHistory").addEventListener("click", loadAdminHistory);
}

// ADMIN ADMISSION LIST
async function loadAdminData() {
  const { data, error } = await supabase
    .from("admissions").select("*").order("created_at", { ascending: false });

  if (error) {
    toast(error.message);
    return;
  }

  const rows = data || [];
  const activeRows = rows.filter(x => x.status !== "rejected");

  $("totalAdmissions").textContent = rows.length;
  $("pendingAdmissions").textContent = rows.filter(x => x.status === "pending").length;
  $("approvedAdmissions").textContent = rows.filter(x => x.status === "approved").length;

  const studentIds = [...new Set(activeRows.map(x => x.student_id))];
  let profileMap = {};

  if (studentIds.length) {
    const { data: profiles, error: profileError } = await supabase
      .from("profiles").select("id,current_course").in("id", studentIds);

    if (profileError) {
      toast("Profile Error: " + profileError.message);
      return;
    }
    (profiles || []).forEach(p => profileMap[p.id] = p.current_course);
  }

  const body = $("admissionRows");

  if (!activeRows.length) {
    body.innerHTML = '<tr><td colspan="8" class="empty">अभी कोई सक्रिय आवेदन नहीं है।</td></tr>';
  } else {
    body.innerHTML = activeRows.map(row => {
      const course = profileMap[row.student_id] || row.course;
      const amount = Number(row.payable_amount ?? 100);
      const payment = row.payment_status || "not_submitted";

      let actions = "";

      if (row.status === "pending") {
        if (payment === "submitted" && amount > 0) {
          actions += `<button class="action-btn approve" data-payment="verified" data-id="${escapeHtml(row.id)}">Verify Payment</button>
            <button class="action-btn reject" data-payment="rejected" data-id="${escapeHtml(row.id)}">Reject Payment</button>`;
        }

        if (payment === "verified") {
          actions += `<button class="action-btn approve" data-status="approved" data-id="${escapeHtml(row.id)}">Approve Admission</button>`;
        } else {
          actions += `<small>भुगतान Verify होने के बाद Approve करें।</small>`;
        }

        actions += `<button class="action-btn reject" data-status="rejected" data-id="${escapeHtml(row.id)}">Reject Admission</button>`;
      } else {
        actions += `<button class="action-btn approve" data-promote="${escapeHtml(row.student_id)}" data-course="${escapeHtml(course)}">Promote</button>`;
      }

      return `
        <tr>
          <td><b>${escapeHtml(row.student_name)}</b><br><small>${escapeHtml(row.father_name)}</small></td>
          <td>${escapeHtml(row.mobile)}</td>
          <td>${escapeHtml(course)}</td>
          <td>₹${Number(row.fee_amount ?? 100)}<br><small>छूट ₹${Number(row.discount_amount ?? 0)}</small><br><b>देय ₹${amount}</b></td>
          <td>${escapeHtml(row.transaction_id || "—")}</td>
          <td>${escapeHtml(paymentLabel(payment))}</td>
          <td>${escapeHtml(row.status.toUpperCase())}</td>
          <td>${actions}</td>
        </tr>`;
    }).join("");
  }

  body.querySelectorAll("[data-payment]").forEach(btn => {
    btn.addEventListener("click", () => updatePaymentStatus(btn.dataset.id, btn.dataset.payment));
  });

  body.querySelectorAll("[data-status]").forEach(btn => {
    btn.addEventListener("click", () => updateAdmission(btn.dataset.id, btn.dataset.status));
  });

  body.querySelectorAll("[data-promote]").forEach(btn => {
    btn.addEventListener("click", () => promoteStudent(btn.dataset.promote, btn.dataset.course));
  });

  await loadRejectedRecords();
  await loadAdminHistory();
}

// ADMIN PAYMENT VERIFICATION
async function updatePaymentStatus(id, paymentStatus) {
  if (!["verified", "rejected"].includes(paymentStatus)) return;

  const confirmText = paymentStatus === "verified"
    ? "क्या आपने UPI Transaction ID और भुगतान जाँच लिया है?"
    : "क्या आप इस भुगतान को Reject करना चाहते हैं?";

  if (!confirm(confirmText)) return;

  const { data: row, error: readError } = await supabase
    .from("admissions").select("payable_amount,payment_status")
    .eq("id", id).single();

  if (readError) {
    toast(readError.message);
    return;
  }

  if (paymentStatus === "verified" &&
      Number(row.payable_amount) > 0 &&
      row.payment_status !== "submitted") {
    toast("यह भुगतान जाँच के लिए जमा नहीं हुआ है।");
    return;
  }

  const { error } = await supabase
    .from("admissions")
    .update({ payment_status: paymentStatus })
    .eq("id", id);

  if (error) {
    toast("Payment Update Error: " + error.message);
    return;
  }

  toast(paymentStatus === "verified" ? "भुगतान Verified हो गया।" : "भुगतान Reject हो गया।");
  await loadAdminData();
}

// APPROVE / REJECT ADMISSION
async function updateAdmission(id, status) {
  const { data: admission, error: fetchError } = await supabase
    .from("admissions")
    .select("student_id,course,payment_status,payable_amount")
    .eq("id", id).single();

  if (fetchError) {
    toast(fetchError.message);
    return;
  }

  if (status === "approved" && admission.payment_status !== "verified") {
    toast("पहले भुगतान Verify करना जरूरी है।");
    return;
  }

  const { error } = await supabase
    .from("admissions").update({ status }).eq("id", id);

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
      toast("Admission Approved, लेकिन Current Class अपडेट नहीं हुई: " + profileError.message);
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

  body.innerHTML = '<tr><td colspan="4">रिकॉर्ड लोड हो रहे हैं...</td></tr>';

  const { data, error } = await supabase
    .from("admissions").select("*").eq("status", "rejected")
    .order("created_at", { ascending: false });

  if (error) {
    body.innerHTML = `<tr><td colspan="4">${escapeHtml(error.message)}</td></tr>`;
    return;
  }

  if (!data?.length) {
    body.innerHTML = '<tr><td colspan="4" class="empty">अभी कोई Rejected आवेदन नहीं है।</td></tr>';
    return;
  }

  body.innerHTML = data.map(row => `
    <tr>
      <td><b>${escapeHtml(row.student_name)}</b><br><small>${escapeHtml(row.father_name)}</small></td>
      <td>${escapeHtml(row.mobile)}</td>
      <td>${escapeHtml(row.course)}</td>
      <td><span class="role-badge">REJECTED</span></td>
    </tr>`).join("");
}

// PROMOTION
async function promoteStudent(studentId, oldCourse) {
  const courseOptions = ["कक्षा 9", "कक्षा 10", "कक्षा 11", "कक्षा 12"];
  const nextCourse = courseOptions[courseOptions.indexOf(oldCourse) + 1];

  const newCourse = prompt(
    `वर्तमान कक्षा: ${oldCourse}\nनई कक्षा लिखें:\n` + courseOptions.join(", "),
    nextCourse || ""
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
    .from("student_course_history").select("*")
    .order("promoted_at", { ascending: false });

  if (error) {
    body.innerHTML = `<tr><td colspan="5">${escapeHtml(error.message)}</td></tr>`;
    return;
  }

  if (!data?.length) {
    body.innerHTML = '<tr><td colspan="5" class="empty">अभी कोई Promotion History नहीं है।</td></tr>';
    return;
  }

  const ids = [...new Set(data.map(x => x.student_id))];
  const { data: profiles } = await supabase
    .from("profiles").select("id,full_name").in("id", ids);

  const nameMap = {};
  (profiles || []).forEach(p => nameMap[p.id] = p.full_name || "विद्यार्थी");

  body.innerHTML = data.map(row => `
    <tr>
      <td>${escapeHtml(nameMap[row.student_id] || "विद्यार्थी")}</td>
      <td>${escapeHtml(row.previous_course || "—")}</td>
      <td>${escapeHtml(row.new_course)}</td>
      <td>${new Date(row.promoted_at).toLocaleDateString("hi-IN")}</td>
      <td>${escapeHtml(row.notes || "—")}</td>
    </tr>`).join("");
}

// COUPON ADMIN MANAGEMENT
async function loadAdminCoupons() {
  const box = $("adminCouponList");
  const { data, error } = await supabase
    .from("admission_coupons").select("*").order("slot");

  if (error) {
    box.textContent = "Coupon लोड नहीं हुए: " + error.message;
    return;
  }

  if (!data?.length) {
    box.textContent = "अभी कोई Coupon नहीं बनाया गया है।";
    return;
  }

  box.innerHTML = data.map(c => `
    <div class="material-item">
      <b>Slot ${c.slot}: ${escapeHtml(c.code)}</b>
      <p>छूट: ${c.discount_percent}%</p>
      <p>स्थिति: ${c.is_active ? "Active" : "Inactive"}</p>
    </div>`).join("");
}

$("couponAdminForm").addEventListener("submit", async event => {
  event.preventDefault();

  const message = $("couponAdminMessage");
  const code = $("adminCouponCode").value.trim().toUpperCase();
  const slot = Number($("couponSlot").value);
  const discount = Number($("adminCouponDiscount").value);
  const isActive = $("adminCouponActive").value === "true";

  if (!code || code.length > 30) {
    message.textContent = "कृपया सही Coupon Code डालें।";
    return;
  }

  message.textContent = "Coupon सेव हो रहा है...";

  const { error } = await supabase.rpc("admin_set_admission_coupon", {
    p_slot: slot,
    p_code: code,
    p_discount_percent: discount,
    p_is_active: isActive
  });

  if (error) {
    message.textContent = "Error: " + error.message;
    return;
  }

  message.textContent = "Coupon सफलतापूर्वक सेव हो गया।";
  $("couponAdminForm").reset();
  $("adminCouponActive").value = "true";
  await loadAdminCoupons();
});

// SECURE STORAGE URL — 5 MINUTES
async function getMaterialUrl(filePath) {
  const { data, error } = await supabase.storage
    .from(BUCKET).createSignedUrl(filePath, 300);
  if (error) throw error;
  return data.signedUrl;
}

// MATERIAL CARD
async function materialCard(item) {
  const typeLabel = item.material_type === "test" ? "📝 TEST" : "📘 NOTES";
  const fileUrl = await getMaterialUrl(item.file_path);

  return `
    <div class="material-item">
      <h3>${typeLabel} — ${escapeHtml(item.title)}</h3>
      <p>${escapeHtml(item.course)} • ${escapeHtml(item.subject)}</p>
      <p>${escapeHtml(item.description || "")}</p>
      <a href="${escapeHtml(fileUrl)}" target="_blank" rel="noopener">PDF खोलें / डाउनलोड करें →</a>
    </div>`;
}

// ADMIN MATERIAL LIST
async function loadAdminMaterials() {
  const box = $("adminMaterialsList");
  box.textContent = "सामग्री लोड हो रही है...";

  const { data, error } = await supabase
    .from("study_materials").select("*")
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
      ${notes.length ? notesHtml.join("") : "<p>अभी कोई Notes नहीं है।</p>"}
      <hr>
      <h3>📝 सभी Tests</h3>
      ${tests.length ? testsHtml.join("") : "<p>अभी कोई Test नहीं है।</p>"}`;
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

  if (!file) {
    message.textContent = "कृपया फाइल चुनें।";
    return;
  }

  if (!/\.(pdf|doc|docx|ppt|pptx)$/i.test(file.name)) {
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
  const material_type = $("materialType").value;
  const course = $("materialCourse").value;
  const subject = $("materialSubject").value;
  const description = $("materialDescription").value.trim();

  if (!title || !material_type || !course || !subject) {
    message.textContent = "कृपया सभी जरूरी जानकारी भरें।";
    return;
  }

  submit.disabled = true;
  message.textContent = "फाइल अपलोड हो रही है...";

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const filePath = `${currentUser.id}/${Date.now()}-${safeName}`;
  let uploaded = false;

  try {
    const { error: uploadError } = await supabase.storage
      .from(BUCKET).upload(filePath, file, {
        cacheControl: "3600", upsert: false
      });

    if (uploadError) throw new Error("Storage Error: " + uploadError.message);
    uploaded = true;

    const { error: insertError } = await supabase
      .from("study_materials").insert({
        title, material_type, course, subject, description,
        file_path: filePath, uploaded_by: currentUser.id
      });

    if (insertError) throw new Error("Database Error: " + insertError.message);

    message.textContent = "सफलता! सामग्री अपलोड हो गई।";
    form.reset();
    $("materialSubject").innerHTML = '<option value="">पहले कक्षा / कोर्स चुनें</option>';
    await loadAdminMaterials();
    toast("Study Material सफलतापूर्वक अपलोड हो गया।");

  } catch (error) {
    console.error("Material Upload Error:", error);
    message.textContent = "अपलोड असफल: " + error.message;
    if (uploaded) console.warn("फाइल Storage में अपलोड हुई; Database जाँचें।");
  } finally {
    submit.disabled = false;
  }
});

// =====================================
// UPI APP SELECTOR
// =====================================

function createUpiAppSelector(params) {
  const payButton = $("upiPayButton");
  let selector = $("upiAppSelector");

  if (!selector) {
    selector = document.createElement("div");
    selector.id = "upiAppSelector";

    selector.style.cssText = `
      display:flex;
      flex-wrap:wrap;
      gap:10px;
      margin-top:14px;
      padding:12px;
      border:1px solid #ddd;
      border-radius:10px;
    `;

    payButton.insertAdjacentElement("afterend", selector);
  }

  selector.innerHTML = `
    <p style="width:100%;font-weight:600;margin:5px 0;">
      भुगतान करने के लिए अपना UPI ऐप चुनें:
    </p>

    <button type="button"
      class="btn btn-outline btn-sm"
      data-upi="gpay">
      Google Pay
    </button>

    <button type="button"
      class="btn btn-outline btn-sm"
      data-upi="phonepe">
      PhonePe
    </button>

    <button type="button"
      class="btn btn-outline btn-sm"
      data-upi="paytm">
      Paytm
    </button>

    <button type="button"
      class="btn btn-outline btn-sm"
      data-upi="other">
      अन्य UPI ऐप
    </button>

    <p style="width:100%;font-size:12px;margin:5px 0;color:#777;">
      ऐप खुलने के बाद भुगतान पूरा करें और वेबसाइट पर वापस आकर Transaction ID भरें।
    </p>
  `;

  const packages = {
    gpay: "com.google.android.apps.nbu.paisa.user",
    phonepe: "com.phonepe.app",
    paytm: "net.one97.paytm"
  };

  selector.querySelectorAll("[data-upi]").forEach(button => {
    button.addEventListener("click", () => {
      const app = button.dataset.upi;
      const query = params.toString();

      if (app === "other") {
        // अन्य UPI ऐप के लिए सामान्य UPI लिंक
        window.location.href = "upi://pay?" + query;
        return;
      }

      const packageName = packages[app];

      // चुने हुए Android UPI ऐप को खोलने का प्रयास
      const intentUrl =
        `intent://pay?${query}` +
        `#Intent;scheme=upi;package=${packageName};end`;

      window.location.href = intentUrl;
    });
  });
}

// STUDENT COUPON PREVIEW AND PAYMENT DISPLAY
function updatePaymentDisplay() {
  $("feeAmount").textContent = "100";
  $("discountAmount").textContent = String(discountAmount);
  $("payableAmount").textContent = String(payableAmount);

  const upiArea = $("upiPaymentArea");
  const freeMessage = $("freeAdmissionMessage");
  const transaction = $("transactionId");
  const payButton = $("upiPayButton");

  let selector = $("upiAppSelector");

  if (payableAmount === 0) {
    upiArea.classList.add("hidden");
    freeMessage.classList.remove("hidden");

    transaction.required = false;
    transaction.value = "";

    if (selector) selector.remove();

    payButton.classList.add("hidden");
    return;
  }

  upiArea.classList.remove("hidden");
  freeMessage.classList.add("hidden");

  transaction.required = true;

  const params = new URLSearchParams({
    pa: UPI_ID,
    pn: UPI_NAME,
    am: String(payableAmount),
    cu: "INR",
    tn: "Admission Fee"
  });

  // पुराने सामान्य UPI बटन को छिपाएँ
  payButton.classList.add("hidden");

  // चार UPI ऐप के विकल्प बनाएँ
  createUpiAppSelector(params);
}

async function applyStudentCoupon() {
  const code = $("couponCode").value.trim().toUpperCase();
  const message = $("couponMessage");

  activeCoupon = null;
  discountAmount = 0;
  payableAmount = 100;

  if (!code) {
    message.textContent = "Coupon Code खाली है। सामान्य फीस ₹100 लागू है।";
    updatePaymentDisplay();
    return;
  }

  message.textContent = "Coupon जाँचा जा रहा है...";

  const { data, error } = await supabase
    .from("admission_coupons")
    .select("code,discount_percent")
    .eq("code", code)
    .eq("is_active", true)
    .maybeSingle();

  if (error) {
    message.textContent = "Coupon जाँच में समस्या: " + error.message;
    updatePaymentDisplay();
    return;
  }

  if (!data) {
    message.textContent = "यह Coupon Code गलत या बंद है।";
    updatePaymentDisplay();
    return;
  }

  activeCoupon = data;
  discountAmount = Math.round(100 * Number(data.discount_percent) / 100);
  payableAmount = 100 - discountAmount;

  message.textContent =
    `${data.discount_percent}% छूट लागू हो गई। अब देय राशि ₹${payableAmount} है।`;

  updatePaymentDisplay();
}

$("applyCoupon").addEventListener("click", applyStudentCoupon);

$("couponCode").addEventListener("input", () => {
  activeCoupon = null;
  discountAmount = 0;
  payableAmount = 100;
  updatePaymentDisplay();
  $("couponMessage").textContent = "कूपन बदल गया है। Apply Coupon दबाएँ।";
});

$("razorpaySoon").addEventListener("click", () => {
  alert("यह सुविधा जल्द शुरू होगी। फिलहाल Direct UPI Payment का उपयोग करें।");
});

// STUDENT ADMISSION STATUS AND FORM VISIBILITY
async function loadMyAdmission() {
  const { data, error } = await supabase
    .from("admissions").select("*")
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
      <b>${escapeHtml(approved.student_name)}</b><br><br>
      Admission Status: <span class="role-badge">APPROVED</span>
      <br><br>भुगतान स्थिति: <b>${escapeHtml(paymentLabel(approved.payment_status))}</b>
      <br><br>आपकी वर्तमान कक्षा:
      <b>${escapeHtml(currentProfile.current_course || approved.course)}</b>
      <p>आपका एडमिशन स्वीकृत है। अब आप अपनी कक्षा की अध्ययन सामग्री देख सकते हैं।</p>`;
  } else {
    formPanel.classList.remove("hidden");

    if (!latest) {
      $("myAdmission").textContent = "अभी कोई आवेदन जमा नहीं किया गया है।";
    } else {
      $("myAdmission").innerHTML = `
        <b>${escapeHtml(latest.student_name)}</b> — ${escapeHtml(latest.course)}
        <br><br>आवेदन की स्थिति:
        <span class="role-badge">${escapeHtml(latest.status.toUpperCase())}</span>
        <br><br>फीस: ₹${Number(latest.fee_amount ?? 100)}
        <br>छूट: ₹${Number(latest.discount_amount ?? 0)}
        <br>देय राशि: ₹${Number(latest.payable_amount ?? 100)}
        <br>भुगतान स्थिति: <b>${escapeHtml(paymentLabel(latest.payment_status))}</b>
        <br>Transaction ID: ${escapeHtml(latest.transaction_id || "—")}
        <p>भुगतान और आवेदन की जाँच Admin द्वारा की जाएगी। भुगतान लंबित हो तो दोबारा भुगतान न करें।</p>`;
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
    courseSelect.innerHTML = '<option value="">अभी कोई Approved कक्षा नहीं है</option>';
    notesBox.textContent = "आपका एडमिशन स्वीकृत होने के बाद यहाँ अध्ययन सामग्री दिखाई देगी।";
    testsBox.textContent = "आपका एडमिशन स्वीकृत होने के बाद यहाँ टेस्ट दिखाई देंगे।";
    return;
  }

  const courseOption = document.createElement("option");
  courseOption.value = approvedCourse;
  courseOption.textContent = approvedCourse;
  courseSelect.appendChild(courseOption);
  courseSelect.value = approvedCourse;

  fillSubjectDropdown(subjectSelect, approvedCourse, "विषय चुनें");
  subjectSelect.disabled = false;

  const { data, error } = await supabase
    .from("study_materials").select("*")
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
  const notes = selected.filter(item => item.material_type !== "test");
  const tests = selected.filter(item => item.material_type === "test");

  notesBox.textContent = "Notes लोड हो रहे हैं...";
  testsBox.textContent = "Tests लोड हो रहे हैं...";

  try {
    const notesHtml = await Promise.all(notes.map(materialCard));
    const testsHtml = await Promise.all(tests.map(materialCard));

    notesBox.innerHTML = notes.length ? notesHtml.join("") : "इस विषय के Notes अभी उपलब्ध नहीं हैं।";
    testsBox.innerHTML = tests.length ? testsHtml.join("") : "इस विषय के Tests अभी उपलब्ध नहीं हैं।";
  } catch (error) {
    notesBox.textContent = "Notes लोड नहीं हुए: " + error.message;
    testsBox.textContent = "Tests लोड नहीं हुए: " + error.message;
  }
}

// STUDENT PROMOTION HISTORY
async function loadStudentHistory() {
  const { data, error } = await supabase
    .from("student_course_history").select("*")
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
    box.innerHTML = `<h2>📋 मेरी कक्षा का इतिहास</h2><div id="studentHistoryList"></div>`;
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
    </div>`).join("");
}

// STUDENT ADMISSION SUBMIT — SECURE RPC
$("admissionForm").addEventListener("submit", async event => {
  event.preventDefault();

  const form = event.currentTarget;
  const formData = new FormData(form);
  const payload = Object.fromEntries(formData.entries());

  const message = $("admissionMessage");
  const submit = form.querySelector('button[type="submit"]');

  if (!currentUser) {
    message.textContent = "कृपया पहले Login करें।";
    return;
  }

  if (payableAmount > 0 && !$("transactionId").value.trim()) {
    message.textContent = "भुगतान के बाद Transaction ID डालना जरूरी है।";
    $("transactionId").focus();
    return;
  }

  if (payableAmount === 0 && $("transactionId").value.trim()) {
    message.textContent = "100% Coupon पर Transaction ID की जरूरत नहीं है।";
    return;
  }

  submit.disabled = true;
  message.textContent = "आवेदन जमा हो रहा है...";

  try {
    const { data: oldRecords, error: checkError } = await supabase
      .from("admissions").select("id,status")
      .eq("student_id", currentUser.id);

    if (checkError) throw checkError;

    if ((oldRecords || []).some(x => x.status === "approved")) {
      throw new Error("आपका एडमिशन पहले से Approved है।");
    }

    const { data, error } = await supabase.rpc("submit_paid_admission", {
      p_student_name: payload.student_name,
      p_father_name: payload.father_name,
      p_mother_name: payload.mother_name || null,
      p_dob: payload.dob || null,
      p_mobile: payload.mobile,
      p_whatsapp: payload.whatsapp || null,
      p_contact_email: payload.contact_email || null,
      p_course: payload.course,
      p_subjects: payload.subjects || null,
      p_address: payload.address,
      p_coupon_code: activeCoupon ? activeCoupon.code : null,
      p_transaction_id: payableAmount > 0 ? $("transactionId").value.trim() : null
    });

    if (error) throw error;

    message.style.color = "#26845f";
    message.textContent =
      `आवेदन जमा हो गया। फीस ₹${data.fee_amount}, छूट ₹${data.discount_amount}, देय ₹${data.payable_amount}। भुगतान Admin द्वारा जाँचा जाएगा।`;

    form.reset();
    activeCoupon = null;
    discountAmount = 0;
    payableAmount = 100;
    $("couponMessage").textContent = "";
    updatePaymentDisplay();

    await loadMyAdmission();

  } catch (error) {
    message.style.color = "#c64e58";
    message.textContent = error.message || "आवेदन जमा नहीं हो पाया।";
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
  activeCoupon = null;
  discountAmount = 0;
  payableAmount = 100;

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

// INITIAL PAYMENT DISPLAY
updatePaymentDisplay();
