// Accounts (e-mail link or Google) and syncing with Supabase. The app keeps working without them:
// progress always lives in this browser first, and is copied to the account when signed in.
import * as store from "./store.js";
import { t } from "./i18n.js";

const PROJECT = "https://iwtgcgtzkuhnioggrngn.supabase.co";
// Publishable key: public by design. The database rules only let each student read and write their own row.
const KEY = "sb_publishable_SL_qqWKyLUC5DOnOHYeJtw_C5blSSD9";
const LIB = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.117.2/+esm";
// Sign-in links by e-mail: Supabase sends them through Resend (see supabase/config.toml).
// Set to false to hide the e-mail form if sending ever stops working; Google sign-in stays.
export const EMAIL_READY = true;

// The sign-in link brings the student back with the session (or an error) in the address.
const back = new URLSearchParams(location.hash.replace(/^#/, ""));
const fromLink = back.has("access_token") || back.has("error_description");
const linkError = back.get("error_description");

// Supabase keeps the session in this browser. Without one (and no sign-in link in the address), the visitor
// is surely signed out, so the app can show the right screen before the sign-in library has loaded.
function storedSession() {
  try { return !!localStorage.getItem("sb-iwtgcgtzkuhnioggrngn-auth-token"); } catch (e) { return false; }
}

let sb = null;
// known: whether we already know if someone is signed in. status: off | syncing | saved | error
const s = { ready: false, failed: false, checked: false, known: !fromLink && !storedSession(), user: null, status: "off", google: false, linkError, fromLink };
const listeners = new Set();
export const onChange = (fn) => listeners.add(fn);
const emit = () => listeners.forEach((fn) => fn());
export const current = () => s;

let timer = null;
store.onSave(() => {
  if (!s.user) return;
  clearTimeout(timer);
  timer = setTimeout(push, 1500);
});
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden" && timer) { clearTimeout(timer); push(); }
});

export async function init() {
  try {
    const { createClient } = await import(LIB);
    sb = createClient(PROJECT, KEY, { auth: { flowType: "implicit", persistSession: true, detectSessionInUrl: true } });
  } catch (e) {
    s.failed = s.checked = s.known = true; emit();
    if (fromLink) location.hash = "#/account";
    return; // offline or blocked: the app simply stays on this device
  }
  s.ready = true;
  sb.auth.onAuthStateChange((event, session) => {
    const u = session?.user || null;
    const changed = u?.id !== s.user?.id;
    s.user = u;
    s.known = true;
    // Supabase calls must not run inside this callback, so the sync starts right after it.
    if (changed && u) setTimeout(pull, 0);
    if (!u) s.status = "off";
    emit();
  });
  fetch(`${PROJECT}/auth/v1/settings`, { headers: { apikey: KEY } })
    .then((r) => r.json())
    .then((j) => { s.google = !!j.external?.google; })
    .catch(() => {})
    .finally(() => { s.checked = true; emit(); });
  // Coming back from a sign-in link: once the session is read from the address, show the account screen.
  if (fromLink) { await sb.auth.getSession(); location.hash = "#/account"; }
}

async function pull() {
  s.status = "syncing"; emit();
  const { data, error } = await sb.from("progress").select("data").maybeSingle();
  if (error) { s.status = "error"; return emit(); }
  if (data) store.mergeIn(data.data);
  await push();
}

async function push() {
  clearTimeout(timer);
  timer = null;
  if (!s.user) return false;
  s.status = "syncing"; emit();
  const { error } = await sb.from("progress").upsert({ user_id: s.user.id, data: store.get() });
  s.status = error ? "error" : "saved";
  emit();
  return !error;
}

// A problem or question from the help button. Works with or without an account.
export async function sendReport(report) {
  if (!sb) return t("You seem to be offline. Check your connection and try again.");
  const { error } = await sb.from("reports").insert(report);
  return error ? t("We couldn't send your message right now. Please try again in a moment.") : null;
}

// The signed-in Supabase client, for Vilma's teacher page (teacher.js).
export const client = () => sb;

const home = () => location.origin + location.pathname;

export async function sendLink(email) {
  const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: home() } });
  if (!error) return null;
  if (error.status === 429 || /rate limit/i.test(error.message)) return t("Too many e-mails were sent just now. Please wait a few minutes and try again.");
  if (/invalid/i.test(error.message)) return t("This e-mail address doesn't look right. Please check it.");
  return t("We couldn't send the e-mail right now. Please try again later.");
}

// The code printed in the same e-mail. On an iPhone, the app on the home screen doesn't share the browser's
// session, so the link would sign the student in to Safari instead: the code signs them in where they are.
export async function verifyCode(email, token) {
  const { error } = await sb.auth.verifyOtp({ email, token, type: "email" });
  if (!error) return null;
  if (error.status === 429 || /rate limit/i.test(error.message)) return t("Too many tries just now. Please wait a few minutes and try again.");
  return t("This code doesn't work: it may be mistyped, already used or more than an hour old. Check it, or ask for a new e-mail.");
}

export function google() {
  return sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: home() } });
}

export async function signOut() {
  // Never wipe this device before its progress is safely in the account.
  if (!(await push())) return t("We couldn't save your progress, so you're still signed in. Check your connection and try again.");
  await sb.auth.signOut();
  s.user = null;
  // The progress is safe in the account; this device starts fresh (it may be shared).
  store.reset();
  emit();
  return null;
}
