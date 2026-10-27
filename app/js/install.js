// "Get the app": puts Elena on the student's home screen, so they open her like any other app.
// A button in the top bar (every screen) and a card on the journey. Android and computers (Chrome, Edge…)
// install in one tap. iPhones and iPads have no install button for websites, so a small window shows
// the taps to do in Safari's Share menu instead.
import { elena } from "./art.js";
import * as stats from "./analytics.js";

const HIDE = "elena-install-hidden";
const ua = navigator.userAgent;
const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const android = /Android/.test(ua);
let prompt = null; // the browser's own install window, when it offers one
const listeners = new Set();
const emit = () => { showTop(); listeners.forEach((fn) => fn()); };
export const onChange = (fn) => listeners.add(fn);

export const installed = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
// Worth offering here: the browser can install, or it's a phone where the steps work.
export const possible = () => !installed() && (!!prompt || ios || android);
function hidden() { try { return !!localStorage.getItem(HIDE); } catch (e) { return false; } }

const PHONE_IC = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v7M9 11l3 3 3-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
function showTop() {
  const b = document.getElementById("get-app");
  if (b) b.hidden = !possible();
}

export function init() {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  const b = document.getElementById("get-app");
  b.innerHTML = `${PHONE_IC}<span>Get the app</span>`;
  b.addEventListener("click", () => go("top"));
  showTop();
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); prompt = e; emit(); });
  addEventListener("appinstalled", () => { prompt = null; stats.track("app_installed"); party(); emit(); });
}

// The tap on any "Get the app" button: the browser's own window if it has one, otherwise the steps.
async function go(from) {
  if (prompt) {
    const p = prompt;
    prompt = null; // the browser's window can only be used once
    p.prompt();
    const { outcome } = await p.userChoice.catch(() => ({ outcome: "dismissed" }));
    stats.track("install_prompt", { outcome, from });
    return emit();
  }
  stats.track("install_steps_shown", { from, device: ios ? "ios" : android ? "android" : "other" });
  panel("Елена на телефонот · Elena on your phone", `${phone()}${steps()}`);
}

const SHARE = `<svg class="ins-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const DOTS = `<svg class="ins-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="19" r="2" fill="currentColor"/></svg>`;
const MORE = `<svg class="ins-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/></svg>`;
function steps() {
  const list = ios
    ? [`Tap the <b>Share</b> button ${SHARE} in Safari. Don't see it? Tap ${MORE} first.`, `Tap <b>Add to Home Screen</b> (scroll down if you need to).`, `Tap <b>Add</b>. That's it!`]
    : [`Open your browser's menu ${DOTS} (top right).`, `Tap <b>Install app</b> or <b>Add to Home screen</b>.`, `Tap <b>Install</b>. That's it!`];
  return `<ol class="ins-steps">${list.map((s, i) => `<li><span class="ins-n">${i + 1}</span><span>${s}</span></li>`).join("")}</ol>
    ${ios ? `<p class="fine">Opened this page from an e-mail or another app? Open it in Safari first: app.macedonianwithvilma.com</p>` : ""}`;
}

// A phone whose home screen gets Elena's icon, again and again.
function phone() {
  const apps = Array.from({ length: 11 }, () => `<i></i>`);
  apps.splice(4, 0, `<img class="ins-me" src="icons/icon-192.png" alt="">`);
  return `<div class="ins-phone" aria-hidden="true"><div class="ins-screen">${apps.join("")}</div><span class="ins-spark s1">✦</span><span class="ins-spark s2">✦</span></div>`;
}

// After installing on Android or a computer: a little party.
function party() {
  const suns = Array.from({ length: 14 }, (_, i) => `<span class="ins-sun" style="--a:${i * 26}deg;--d:${(i % 4) * 0.08}s">☀</span>`).join("");
  panel("Супер! · Great!", `<div class="ins-party"><div class="ins-burst" aria-hidden="true">${suns}</div><div class="elena">${elena("cheer")}</div></div>
    <p style="text-align:center"><b>Elena is on your home screen.</b><br><span class="muted">Tap her icon any time and we'll go on with the journey. До скоро!</span></p>`);
}

let opener = null;
function panel(title, body) {
  close();
  opener = document.activeElement;
  document.body.insertAdjacentHTML("beforeend", `<div class="hp-scrim" id="ins-scrim"></div>
    <section class="ins-panel" id="ins-panel" role="dialog" aria-modal="true" aria-labelledby="ins-title">
      <div class="hp-head"><h2 id="ins-title">${title}</h2><button type="button" class="hp-icon" id="ins-x" aria-label="Close">✕</button></div>
      <div class="hp-body">${body}<button type="button" class="btn primary wide" id="ins-ok">OK</button></div></section>`);
  document.getElementById("ins-scrim").addEventListener("click", close);
  document.getElementById("ins-x").addEventListener("click", close);
  document.getElementById("ins-ok").addEventListener("click", close);
  document.getElementById("ins-ok").focus();
}
function close() {
  if (!document.getElementById("ins-panel")) return;
  document.getElementById("ins-panel").remove();
  document.getElementById("ins-scrim").remove();
  opener?.focus?.();
}
document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });

// The card on the journey screen. talk() draws Elena with her speech bubble.
export function card(talk) {
  if (!possible() || hidden()) return "";
  return `<div class="card" id="install">${talk("wave", "Стави ме на телефонот!", "Put me on your phone! I'll sit on your home screen like any other app: one tap and we're learning, no link to look for.")}
    <div class="row"><button type="button" class="btn primary" data-ins="go">${PHONE_IC.replace("<svg", '<svg class="ins-ic"')}Get the app</button><button type="button" class="btn ghost" data-ins="hide">Not now</button></div></div>`;
}

// Buttons inside the view, wherever card() was drawn.
export function wire(root) {
  root.querySelectorAll("[data-ins]").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.ins === "go") return go("card");
    try { localStorage.setItem(HIDE, "1"); } catch (e) { /* shown again next visit: fine */ }
    emit();
  }));
}
