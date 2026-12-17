// Visits, time spent and lessons finished, measured with PostHog (EU servers, Frankfurt).
// Nothing is stored on the device (no cookies): a visit lasts until the page is closed. Signed-in students
// are recognised by their account number, never their e-mail. Everything stays off while KEY is empty.
// Vilma's own visits and tests on this computer (localhost) are never counted.
import * as cloud from "./cloud.js";

// Project key of the PostHog project "Elena": public by design, it can only send events.
const KEY = "phc_ovMbG4vKpAuXhDmNRbfLT7Bp8gcyqgBauAQBSxv3Ajta";
const HOST = "https://eu.i.posthog.com";
const LIB = "https://cdn.jsdelivr.net/npm/posthog-js@1.435.5/+esm";

// A sign-in link brings secret keys and the e-mail in the address (#access_token=…&refresh_token=…).
// They must never reach the statistics: every text sent to PostHog that holds one is cut before the "#".
const SECRET = /(access|refresh|provider|provider_refresh)_token=|token_hash=|error_description=/;
function clean(v) {
  if (typeof v === "string") return !SECRET.test(v) ? v : v.includes("#") ? v.slice(0, v.indexOf("#")) + "#/sign-in" : "sign-in";
  if (Array.isArray(v)) return v.map(clean);
  if (v && Object.getPrototypeOf(v) === Object.prototype) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)]));
  return v;
}
// Set on a device once Vilma signs in there, so her visits stay uncounted even when she is signed out.
// Also set by the link macedonianwithvilma.com/?moi (it ends here as ?moi), opened once on each phone or
// computer of Vilma and Pierre; ?moi=non counts the device again.
const MUTE = "elena-teacher";

let ph = null;
const waiting = []; // events from before the library has loaded
let who = null;
let off = !KEY || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
const ask = new URLSearchParams(location.search);
if (ask.has("moi")) {
  const counted = ask.get("moi") === "non";
  let ok = true;
  try { if (counted) localStorage.removeItem(MUTE); else localStorage.setItem(MUTE, "1"); } catch (e) { ok = false; }
  if (!counted) off = true;
  history.replaceState(null, "", location.pathname + location.hash);
  const note = document.createElement("p");
  note.setAttribute("role", "status");
  note.textContent = !ok ? "Ce navigateur bloque la mémoire : impossible de retenir cet appareil."
    : counted ? "Cet appareil est de nouveau compté dans les statistiques."
    : "✓ Cet appareil n'est plus compté dans les statistiques (site et app).";
  note.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:99;margin:0;"
    + "padding:12px 18px;border-radius:12px;background:#1f1a17;color:#fff;font:15px/1.4 system-ui,sans-serif;"
    + "box-shadow:0 6px 24px #0004;max-width:calc(100% - 32px);text-align:center";
  document.body.append(note);
  setTimeout(() => note.remove(), 8000);
}
try { if (localStorage.getItem(MUTE) === "1") off = true; } catch (e) { /* storage blocked */ }

function send(name, props) {
  if (off) return;
  if (ph) ph.capture(name, props);
  else if (waiting.length < 50) waiting.push([name, props]);
}
// A screen of the app (the address after # is not seen as a new page by PostHog on its own).
export const page = (screen) => send("$pageview", clean({ $current_url: location.href, screen }));
export const track = (name, props = {}) => send(name, props);

function mute() {
  off = true;
  waiting.length = 0;
  ph?.opt_out_capturing();
  try { localStorage.setItem(MUTE, "1"); } catch (e) { /* storage blocked: muted for this visit only */ }
}

async function follow() {
  const id = cloud.current().user?.id || null;
  if (off || !ph || id === who) return;
  const before = who;
  who = id;
  if (id && (await cloud.client()?.rpc("is_teacher"))?.data) return mute();
  if (id) ph.identify(id);
  else if (before) ph.reset();
}

// Wait (at most 5 seconds) until the sign-in library knows who is here, so Vilma's first screens aren't sent.
const settled = () => new Promise((done) => {
  const ok = () => { const c = cloud.current(); return c.failed || c.known; };
  let n = 0;
  const t = setInterval(() => { if (ok() || ++n > 50) { clearInterval(t); done(); } }, 100);
});

export async function init() {
  if (off) return;
  try {
    const { default: posthog } = await import(LIB);
    posthog.init(KEY, {
      api_host: HOST,
      persistence: "memory",
      person_profiles: "identified_only",
      capture_pageview: false,
      capture_pageleave: true,
      autocapture: false,
      disable_session_recording: true,
      disable_surveys: true,
      respect_dnt: true,
      before_send: clean, // also covers what the library adds itself ($current_url, $pageleave, first address)
    });
    ph = posthog;
  } catch (e) {
    return; // blocked or offline: the app works the same without it
  }
  await settled();
  await follow();
  if (off) return;
  waiting.splice(0).forEach(([n, p]) => ph.capture(n, p));
  cloud.onChange(follow);
}
