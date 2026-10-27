// "Get the app": puts Elena on the student's home screen, so they open her like any other app.
// A button in the top bar, on every screen, on phones and tablets only: on a computer the app changes little.
// Android installs in one tap. iPhones and iPads have no install button for websites, so a small window shows
// the taps to do instead, for the browser the student is using, with an arrow to the right button.
import { elena } from "./art.js";
import * as stats from "./analytics.js";
import { t } from "./i18n.js";

const ua = navigator.userAgent;
const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const android = /Android/.test(ua);
// Which browser: the Share button and the menu are in a different place in each one.
const browser = /Instagram|FBAN|FBAV|FB_IAB|Line\/|TikTok|musical_ly|Snapchat/.test(ua) ? "inapp"
  : /CriOS/.test(ua) ? "chrome" : /FxiOS/.test(ua) ? "firefox" : /EdgiOS/.test(ua) ? "edge"
  : ios ? "safari" : /SamsungBrowser/.test(ua) ? "samsung" : /Firefox/.test(ua) ? "firefox" : "chrome";
const ipad = ios && !/iPhone|iPod/.test(ua);
let prompt = null; // the browser's own install window, when it offers one

export const installed = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
// Worth offering on phones and tablets, where the app sits on the home screen. Not on computers.
export const possible = () => !installed() && (ios || android);

const PHONE_IC = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v7M9 11l3 3 3-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
function showTop() {
  const b = document.getElementById("get-app");
  if (b) b.hidden = !possible();
}

export function init() {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  const b = document.getElementById("get-app");
  b.innerHTML = `${PHONE_IC}<span>${t("Get the app")}</span>`;
  b.title = t("Get the app"); // shown on hover when a narrow window leaves only the icon
  b.addEventListener("click", () => go("top"));
  showTop();
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); prompt = e; showTop(); });
  addEventListener("appinstalled", () => { prompt = null; stats.track("app_installed"); party(); showTop(); });
}

// The tap on any "Get the app" button: the browser's own window if it has one, otherwise the steps.
async function go(from) {
  if (prompt) {
    const p = prompt;
    prompt = null; // the browser's window can only be used once
    p.prompt();
    const { outcome } = await p.userChoice.catch(() => ({ outcome: "dismissed" }));
    stats.track("install_prompt", { outcome, from });
    return showTop();
  }
  stats.track("install_steps_shown", { from, device: ios ? "ios" : android ? "android" : "other", browser });
  panel(t("Elena on your phone"), "Елена на телефонот", `${browser === "inapp" ? "" : phone()}${steps()}`);
  const arrow = where();
  if (arrow) document.body.insertAdjacentHTML("beforeend", `<div class="ins-arrow ${arrow}" id="ins-arrow" aria-hidden="true"><span>${arrow === "up" ? "↑" : "↓"}</span></div>`);
  document.getElementById("ins-copy")?.addEventListener("click", async (e) => {
    try { await navigator.clipboard.writeText(location.origin); e.target.textContent = t("Copied ✓"); } catch (err) { e.target.textContent = location.host; }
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
// The words in bold are the phone's own buttons: in the phone's language, which is usually the student's.
const IC = { share: SHARE, dots: DOTS, more: MORE, bars: BARS, add: ADD };
const ADD_STEPS = [t("Tap <b>Add to Home Screen</b> {add}. Don't see it? Scroll down the list.", IC), t("Tap <b>Add</b>. Elena's icon is on your home screen!")];
const STEPS = {
  ios: {
    chrome: [t("Tap the <b>Share</b> button {share} at the top right, in the address bar.", IC), ...ADD_STEPS],
    safari: [ipad ? t("Tap the <b>Share</b> button {share} at the top right.", IC) : t("Tap the <b>Share</b> button {share} in Safari's bar. Only see {more}? Tap it, then <b>Share</b>.", IC), ...ADD_STEPS],
    firefox: [t("Tap the menu {bars} at the bottom right, then <b>Share</b> {share}.", IC), ...ADD_STEPS],
    edge: [t("Tap {more} at the bottom, then <b>Share</b> {share}.", IC), ...ADD_STEPS],
  },
  android: {
    chrome: [t("Tap the menu {dots} at the top right.", IC), t("Tap <b>Add to Home screen</b> or <b>Install app</b>."), t("Tap <b>Install</b> (or <b>Add</b>). Elena's icon is on your home screen!")],
    samsung: [t("Tap the menu {bars} at the bottom right.", IC), t("Tap <b>Add page to</b>, then <b>Home screen</b>."), t("Tap <b>Add</b>. Elena's icon is on your home screen!")],
    firefox: [t("Tap the menu {dots}.", IC), t("Tap <b>Add to Home screen</b> or <b>Install</b>."), t("Tap <b>Add</b>. Elena's icon is on your home screen!")],
  },
};
function steps() {
  // Inside Instagram, Facebook… the page can't be added: it has to be opened in the real browser first.
  const real = ios ? "Safari" : "Chrome";
  if (browser === "inapp") return `<p>${t("<b>This page is open inside another app.</b> To put Elena on your phone, open it in {browser} first:", { browser: real })}</p>
    <ol class="ins-steps"><li><span class="ins-n">1</span><span>${t("Tap {more} or {dots} at the top or bottom of the screen.", IC)}</span></li><li><span class="ins-n">2</span><span>${t("Tap <b>Open in browser</b> (or <b>Open in {browser}</b>).", { browser: real })}</span></li><li><span class="ins-n">3</span><span>${t("Tap <b>{button}</b> again over there.", { button: t("Get the app") })}</span></li></ol>
    <button type="button" class="btn" id="ins-copy">${t("Copy the link")}</button>`;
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
  panel(t("Great!"), "Супер!", `<div class="ins-party"><div class="ins-burst" aria-hidden="true">${suns}</div><div class="elena">${elena("cheer")}</div></div>
    <p style="text-align:center"><b>${t("Elena is on your home screen.")}</b><br><span class="muted">${t("Tap her icon any time and we'll go on with the journey.")} До скоро!</span></p>`);
}

let opener = null;
function panel(title, mk, body) {
  close();
  opener = document.activeElement;
  document.body.insertAdjacentHTML("beforeend", `<div class="hp-scrim" id="ins-scrim"></div>
    <section class="ins-panel" id="ins-panel" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="ins-title">
      <div class="hp-head"><h2 id="ins-title">${title}<small lang="mk">${mk}</small></h2><button type="button" class="hp-icon" id="ins-x" aria-label="${t("Close")}">✕</button></div>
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

