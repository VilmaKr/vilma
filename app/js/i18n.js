// The student's language for explanations and buttons: English, French or Italian. Macedonian is always
// there too. Texts are written in English in the code and the lessons; i18n/fr.js and i18n/it.js give each
// English text its translation, and a text missing there simply stays in English.
// The first visit follows the phone's language; the flag in the top bar changes it.
const KEY = "elena-lang";

// Round flags, drawn here so they look the same on every phone and computer.
const FLAGS = {
  en: `<svg viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="60" height="30" fill="#012169"/><path d="M0 0l60 30M60 0L0 30" stroke="#fff" stroke-width="6"/><path d="M0 0l60 30M60 0L0 30" stroke="#C8102E" stroke-width="2"/><path d="M30 0v30M0 15h60" stroke="#fff" stroke-width="10"/><path d="M30 0v30M0 15h60" stroke="#C8102E" stroke-width="6"/></svg>`,
  fr: `<svg viewBox="0 0 3 2" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1" height="2" fill="#0055A4"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#EF4135"/></svg>`,
  it: `<svg viewBox="0 0 3 2" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1" height="2" fill="#009246"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#CE2B37"/></svg>`,
};
export const LANGS = [
  { id: "en", name: "English" },
  { id: "fr", name: "Français" },
  { id: "it", name: "Italiano" },
];

function chosen() {
  try { const l = localStorage.getItem(KEY); if (FLAGS[l]) return l; } catch (e) { /* not saved: use the phone's language */ }
  for (const l of navigator.languages || [navigator.language || ""]) {
    const id = String(l).slice(0, 2).toLowerCase();
    if (FLAGS[id]) return id;
  }
  return "en";
}
export const lang = chosen();
document.documentElement.lang = lang;
// Loaded before any screen is drawn: every module that shows text imports this one.
const dict = lang === "en" ? {} : (await import(`../i18n/${lang}.js`)).default;

// t("Next review in {n} days.", { n: 3 }) → the text in the student's language, with the values filled in.
export function t(en, vars) {
  let s = dict[en] ?? en;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  return s;
}

const flag = (id) => `<span class="flag">${FLAGS[id]}</span>`;
// The flag button in the top bar, its little menu, and the fixed texts of the page.
export function init(onChange) {
  document.querySelectorAll("[data-t]").forEach((el) => (el.textContent = t(el.textContent.trim())));
  document.querySelectorAll("[data-t-label]").forEach((el) => el.setAttribute("aria-label", t(el.getAttribute("aria-label"))));
  document.querySelectorAll("[data-t-title]").forEach((el) => (el.title = t(el.title)));
  const box = document.getElementById("lang");
  const name = LANGS.find((l) => l.id === lang).name;
  box.innerHTML = `<button type="button" class="lang-btn" id="lang-btn" aria-haspopup="true" aria-expanded="false" aria-controls="lang-menu" aria-label="${t("Language")}: ${name}" title="${t("Language")}">${flag(lang)}</button>
    <div class="lang-menu" id="lang-menu" hidden>${LANGS.map((l) => `<button type="button" data-lang="${l.id}" ${l.id === lang ? 'aria-current="true"' : ""}>${flag(l.id)}<span lang="${l.id}">${l.name}</span>${l.id === lang ? '<span class="lang-on" aria-hidden="true">✓</span>' : ""}</button>`).join("")}</div>`;
  const btn = document.getElementById("lang-btn"), menu = document.getElementById("lang-menu");
  // With the keyboard, the focus goes into the menu; with a finger or a mouse it stays put.
  const show = (open, keys) => { menu.hidden = !open; btn.setAttribute("aria-expanded", open); if (open && keys) menu.querySelector("[aria-current]").focus(); };
  btn.addEventListener("click", (e) => show(menu.hidden, e.detail === 0));
  document.addEventListener("click", (e) => { if (!menu.hidden && !box.contains(e.target)) show(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { show(false); btn.focus(); } });
  menu.addEventListener("click", (e) => {
    const id = e.target.closest("[data-lang]")?.dataset.lang;
    if (!id) return;
    if (id === lang) return show(false);
    try { localStorage.setItem(KEY, id); } catch (err) { /* only for this visit */ }
    onChange?.(id);
    location.reload(); // every screen is drawn again in the new language
  });
}
