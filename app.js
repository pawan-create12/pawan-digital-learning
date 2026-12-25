import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// 1) Supabase project URL और anon/publishable key यहाँ डालें।
const SUPABASE_URL = "https://xeyojwebwqwsndnijwrh.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_52IutaY8292jux2Ap9_kxA_GJ0cDh6a";
const configured = !SUPABASE_URL.includes("YOUR_") && !SUPABASE_ANON_KEY.includes("YOUR_");
const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const $ = (id) => document.getElementById(id);
let authMode = "login";
let selectedRole = "student";
let currentUser = null;
let currentProfile = null;

$("year").textContent = new Date().getFullYear();

function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  setTimeout(() => $("toast").classList.remove("show"), 3000);
}
function show(view) {
  ["welcomeView","authView","dashboardView"].forEach(id => $(id).classList.add("hidden"));
  $(view).classList.remove("hidden");
}
function authMessage(message, error=false) {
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
document.querySelectorAll("[data-open]").forEach(btn => btn.addEventListener("click", () => openAuth(btn.dataset.open)));
$("backHome").addEventListener("click", () => show("welcomeView"));
$("loginTab").addEventListener("click", () => setAuthMode("login"));
$("signupTab").addEventListener("click", () => { selectedRole = "student"; setAuthMode("signup"); });

$("authForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!configured) return authMessage("पहले app.js में Supabase URL और anon key सेट करें। निर्देश README में हैं।", true);
  const email = $("authEmail").value.trim();
  const password = $("authPassword").value;
  $("authSubmit").disabled = true;
  try {
    if (authMode === "signup") {
      if (selectedRole === "admin") throw new Error("Admin अकाउंट केवल Owner द्वारा बनाया/स्वीकृत किया जा सकता है।");
      const { data, error } = await supabase.auth.signUp({
        email, password,
        options: { data: { full_name: $("authName").value.trim() } }
      });
      if (error) throw error;
      authMessage(data.session ? "अकाउंट बन गया। आपका डैशबोर्ड खुल रहा है।" : "अकाउंट बन गया। ईमेल सत्यापन पूरा करके लॉगिन करें।");
      if (data.session) await loadDashboard(data.user);
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await loadDashboard(data.user);
    }
  } catch (error) { authMessage(error.message || "कुछ गलत हुआ। दोबारा प्रयास करें।", true); }
  finally { $("authSubmit").disabled = false; }
});

async function loadDashboard(user) {
  currentUser = user;
  const { data: profile, error } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (error) throw error;
  currentProfile = profile;
  $("logoutBtn").classList.remove("hidden");
  $("dashWelcome").textContent = `स्वागत है, ${profile.full_name || user.email}`;
  show("dashboardView");
  if (profile.role === "owner_admin") {
    $("dashTitle").textContent = "Admin Dashboard";
    $("roleBadge").textContent = "OWNER ADMIN";
    $("adminPanel").classList.remove("hidden");
    $("studentPanel").classList.add("hidden");
    await loadAdminData();
  } else {
    $("dashTitle").textContent = "Student Dashboard";
    $("roleBadge").textContent = "STUDENT";
    $("studentPanel").classList.remove("hidden");
    $("adminPanel").classList.add("hidden");
    $("studentName").textContent = `नमस्ते, ${profile.full_name || "विद्यार्थी"}!`;
    await loadMyAdmission();
  }
}
async function loadAdminData() {
  const { data, error } = await supabase.from("admissions").select("*").order("created_at", { ascending: false });
  if (error) { toast(error.message); return; }
  const rows = data || [];
  $("totalAdmissions").textContent = rows.length;
  $("pendingAdmissions").textContent = rows.filter(x => x.status === "pending").length;
  $("approvedAdmissions").textContent = rows.filter(x => x.status === "approved").length;
  const body = $("admissionRows");
  if (!rows.length) { body.innerHTML = '<tr><td colspan="5" class="empty">अभी कोई आवेदन नहीं है।</td></tr>'; return; }
  body.innerHTML = rows.map(row => `<tr>
    <td><b>${escapeHtml(row.student_name)}</b><br><small>${escapeHtml(row.father_name)}</small></td>
    <td>${escapeHtml(row.mobile)}</td><td>${escapeHtml(row.course)}</td>
    <td><span class="role-badge">${escapeHtml(row.status.toUpperCase())}</span></td>
    <td>${row.status === "pending" ? `<button class="action-btn approve" data-status="approved" data-id="${row.id}">Approve</button><button class="action-btn reject" data-status="rejected" data-id="${row.id}">Reject</button>` : "—"}</td>
  </tr>`).join("");
  body.querySelectorAll("[data-status]").forEach(btn => btn.addEventListener("click", () => updateAdmission(btn.dataset.id, btn.dataset.status)));
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
}
async function updateAdmission(id, status) {
  const { error } = await supabase.from("admissions").update({ status }).eq("id", id);
  if (error) toast(error.message); else { toast("आवेदन की स्थिति अपडेट हो गई।"); await loadAdminData(); }
}
$("refreshAdmin").addEventListener("click", loadAdminData);

$("admissionForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const formElement = event.currentTarget;
  const form = new FormData(formElement);
  const payload = Object.fromEntries(form.entries());

  payload.student_id = currentUser.id;
  payload.status = "pending";

  const message = $("admissionMessage");
  const submit = formElement.querySelector("button[type=submit]");

  submit.disabled = true;

  try {
    const { error } = await supabase
      .from("admissions")
      .insert(payload);

    if (error) throw error;

    message.textContent =
      "आपका आवेदन सफलतापूर्वक जमा हो गया है। Admin की समीक्षा के बाद स्थिति यहाँ दिखेगी।";

    message.style.color = "#26845f";

    formElement.reset();

    await loadMyAdmission();

  } catch (error) {
    message.textContent = error.message;
    message.style.color = "#c64e58";
  } finally {
    submit.disabled = false;
  }
});
async function loadMyAdmission() {
  const { data, error } = await supabase.from("admissions").select("*").eq("student_id", currentUser.id).order("created_at", { ascending: false }).limit(1);
  if (error) { $("myAdmission").textContent = error.message; return; }
  if (!data?.length) { $("myAdmission").textContent = "अभी कोई आवेदन जमा नहीं किया गया है।"; return; }
  const item = data[0];
  $("myAdmission").innerHTML = `<b>${escapeHtml(item.student_name)}</b> — ${escapeHtml(item.course)}<br><br>आवेदन की स्थिति: <span class="role-badge">${escapeHtml(item.status.toUpperCase())}</span>`;
}
$("logoutBtn").addEventListener("click", async () => {
  if (supabase) await supabase.auth.signOut();
  currentUser = null; currentProfile = null;
  $("logoutBtn").classList.add("hidden"); show("welcomeView");
});
if (supabase) {
  supabase.auth.getSession().then(({ data }) => { if (data.session) loadDashboard(data.session.user).catch(e => toast(e.message)); });
  supabase.auth.onAuthStateChange((_event, session) => {
    if (!session) { currentUser = null; currentProfile = null; $("logoutBtn").classList.add("hidden"); }
  });
} else {
  $("authMessage").textContent = "डेमो स्क्रीन तैयार है। ऑनलाइन लॉगिन चालू करने के लिए Supabase कनेक्शन जोड़ें।";
}
if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(console.warn));
