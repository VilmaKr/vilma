// "Get the app": puts Elena on the student's home screen, so they open her like any other app.
// A button in the top bar (every screen) and a card on the journey. Android and computers (Chrome, Edge…)
// install in one tap. iPhones and iPads have no install button for websites, so a small window shows
// the taps to do instead, for the browser the student is using, with an arrow to the right button.
import { elena } from "./art.js";
import * as stats from "./analytics.js";

const HIDE = "elena-install-hidden";
const ua = navigator.userAgent;
const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const android = /Android/.test(ua);
// Which browser: the Share button and the menu are in a different place in each one.
const browser = /Instagram|FBAN|FBAV|FB_IAB|Line\/|TikTok|musical_ly|Snapchat/.test(ua) ? "inapp"
  : /CriOS/.test(ua) ? "chrome" : /FxiOS/.test(ua) ? "firefox" : /EdgiOS/.test(ua) ? "edge"
  : ios ? "safari" : /SamsungBrowser/.test(ua) ? "samsung" : /Firefox/.test(ua) ? "firefox" : "chrome";
const ipad = ios && !/iPhone|iPod/.test(ua);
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
  stats.track("install_steps_shown", { from, device: ios ? "ios" : android ? "android" : "other", browser });
  panel("Elena on your phone", "Елена на телефонот", `${browser === "inapp" ? "" : phone()}${steps()}`);
  const arrow = where();
  if (arrow) document.body.insertAdjacentHTML("beforeend", `<div class="ins-arrow ${arrow}" id="ins-arrow" aria-hidden="true"><span>${arrow === "up" ? "↑" : "↓"}</span></div>`);
  document.getElementById("ins-copy")?.addEventListener("click", async (e) => {
    try { await navigator.clipboard.writeText(location.origin); e.target.textContent = "Copied ✓"; } catch (err) { e.target.textContent = location.host; }
  });
}
// Where the button for step 1 sits on the screen, when we're sure: an arrow points at it.
function where() {
  if (ios && browser === "chrome") return "up";
  if (android && browser === "chrome") return "up";
  if (ipad && browser === "safari") return "up";
  return "";
}

const SHARE = `<svg class="ins-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const DOTS = `<svg class="ins-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="19" r="2" fill="currentColor"/></svg>`;
const MORE = `<svg class="ins-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/></svg>`;
const BARS = `<svg class="ins-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const ADD = `<svg class="ins-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const ADD_STEPS = [`Tap <b>Add to Home Screen</b> ${ADD}. Don't see it? Scroll down the list.`, `Tap <b>Add</b>. Elena's icon is on your home screen!`];
const STEPS = {
  ios: {
    chrome: [`Tap the <b>Share</b> button ${SHARE} at the top right, in the address bar.`, ...ADD_STEPS],
    safari: [ipad ? `Tap the <b>Share</b> button ${SHARE} at the top right.` : `Tap the <b>Share</b> button ${SHARE} in Safari's bar. Only see ${MORE}? Tap it, then <b>Share</b>.`, ...ADD_STEPS],
    firefox: [`Tap the menu ${BARS} at the bottom right, then <b>Share</b> ${SHARE}.`, ...ADD_STEPS],
    edge: [`Tap ${MORE} at the bottom, then <b>Share</b> ${SHARE}.`, ...ADD_STEPS],
  },
  android: {
    chrome: [`Tap the menu ${DOTS} at the top right.`, `Tap <b>Add to Home screen</b> or <b>Install app</b>.`, `Tap <b>Install</b> (or <b>Add</b>). Elena's icon is on your home screen!`],
    samsung: [`Tap the menu ${BARS} at the bottom right.`, `Tap <b>Add page to</b>, then <b>Home screen</b>.`, `Tap <b>Add</b>. Elena's icon is on your home screen!`],
    firefox: [`Tap the menu ${DOTS}.`, `Tap <b>Add to Home screen</b> or <b>Install</b>.`, `Tap <b>Add</b>. Elena's icon is on your home screen!`],
  },
};
function steps() {
  // Inside Instagram, Facebook… the page can't be added: it has to be opened in the real browser first.
  if (browser === "inapp") return `<p><b>This page is open inside another app.</b> To put Elena on your phone, open it in ${ios ? "Safari" : "Chrome"} first:</p>
    <ol class="ins-steps"><li><span class="ins-n">1</span><span>Tap ${MORE} or ${DOTS} at the top or bottom of the screen.</span></li><li><span class="ins-n">2</span><span>Tap <b>Open in browser</b> (or <b>Open in ${ios ? "Safari" : "Chrome"}</b>).</span></li><li><span class="ins-n">3</span><span>Tap <b>Get the app</b> again over there.</span></li></ol>
    <button type="button" class="btn" id="ins-copy">Copy the link</button>`;
  const list = STEPS[ios ? "ios" : "android"][browser] || STEPS[ios ? "ios" : "android"][ios ? "safari" : "chrome"];
  return `<ol class="ins-steps">${list.map((s, i) => `<li><span class="ins-n">${i + 1}</span><span>${s}</span></li>`).join("")}</ol>`;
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
  panel("Great!", "Супер!", `<div class="ins-party"><div class="ins-burst" aria-hidden="true">${suns}</div><div class="elena">${elena("cheer")}</div></div>
    <p style="text-align:center"><b>Elena is on your home screen.</b><br><span class="muted">Tap her icon any time and we'll go on with the journey. До скоро!</span></p>`);
}

let opener = null;
function panel(title, mk, body) {
  close();
  opener = document.activeElement;
  document.body.insertAdjacentHTML("beforeend", `<div class="hp-scrim" id="ins-scrim"></div>
    <section class="ins-panel" id="ins-panel" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="ins-title">
      <div class="hp-head"><h2 id="ins-title">${title}<small lang="mk">${mk}</small></h2><button type="button" class="hp-icon" id="ins-x" aria-label="Close">✕</button></div>
      <div class="hp-body">${body}<button type="button" class="btn primary wide" id="ins-ok">OK</button></div></section>`);
  document.getElementById("ins-scrim").addEventListener("click", close);
  document.getElementById("ins-x").addEventListener("click", close);
  document.getElementById("ins-ok").addEventListener("click", close);
  document.getElementById("ins-panel").focus();
}
function close() {
  if (!document.getElementById("ins-panel")) return;
  document.getElementById("ins-panel").remove();
  document.getElementById("ins-scrim").remove();
  document.getElementById("ins-arrow")?.remove();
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
