// The Elena help button: frequently asked questions and "Report a problem", on every screen.
// Reports go to the Supabase "reports" table with where the student was (never their e-mail).
import { elena } from "./art.js";
import { esc } from "./exercises.js";
import * as cloud from "./cloud.js";
import { t } from "./i18n.js";

const FAQ = [
  { group: `${t("Using the app")} · Апликацијата`, items: [
    { id: "save", q: t("How do I save my progress?"), mk: "Како да го зачувам напредокот?",
      a: () => t(cloud.EMAIL_READY ? "Tap the person icon at the top and continue with Google or your e-mail. Your suns, words and reviews are then saved to your account and follow you on your phone, tablet and computer. Without signing in, they stay on this device only." : "Tap the person icon at the top and continue with Google. Your suns, words and reviews are then saved to your account and follow you on your phone, tablet and computer. Without signing in, they stay on this device only.") },
    { id: "suns", q: t("How do I earn suns?"), mk: "Како да добијам сонца?",
      a: () => t("Each lesson gives up to 3 suns. Answer 9 questions out of 10 right on the first try for 3 suns, 7 out of 10 for 2 suns. You can redo a lesson any time to get more.") },
    { id: "locked", q: t("Why is a lesson locked?"), mk: "Зошто е лекцијата заклучена?",
      a: () => t("Lessons open one after the other: finish the stop before it and the next one opens. If you already know some Macedonian, take the <b>Level test</b> to start further along the journey.") },
    { id: "review", q: t("What is Review?"), mk: "Што е повторување?",
      a: () => t("Words and questions you've met come back just before you'd forget them: after 1 day, then 2, 4, 7, 15 and 30 days. A few minutes of Review each day is the best way to remember.") },
  ]},
  { group: `${t("Macedonian")} · Македонски`, items: [
    { id: "type", q: t("How do I type Cyrillic letters?"), mk: "Како да пишувам на кирилица?",
      a: () => t("In typing questions, use the letter buttons under the box. To write Cyrillic everywhere, add the <b>Macedonian</b> keyboard in your phone or computer settings.") },
    { id: "stress", q: t("Where is the stress in a word?"), mk: "Каде е акцентот?",
      a: () => t("Almost always on the third syllable from the end: <b>ТЕ</b>-ле-фон, <b>ПРИ</b>-ја-тел. Words with two syllables are stressed on the first one: <b>МА</b>-ма.") },
    { id: "you", q: t("When do I say ти and when Вие?"), mk: "Ти или Вие?",
      a: () => t("<b>Ти</b> is for friends, family and children. <b>Вие</b> is for one person you don't know well, someone older, or more than one person.") },
  ]},
];
const KINDS = [
  { id: "wrong", en: "Wrong answer", mk: "Грешен одговор" },
  { id: "typo", en: "Spelling mistake", mk: "Печатна грешка" },
  { id: "broken", en: "Something doesn't work", mk: "Нешто не работи" },
  { id: "other", en: "Other or a question", mk: "Друго или прашање" },
];
const SCREENS = { home: "Journey", lesson: "Lesson", review: "Review", notebook: "Notebook", test: "Level test", account: "Account" };
const HINT_KEY = "elena-help-hint-seen";

let place = { screen: "home" };
// Where the student is, so a report says it without asking. Called by the screens.
export function setPlace(p) { place = p; }

let fab, hint, panel, scrim, body, back, title;
let current = { view: "home" }, trail = [], lastFocus = null;
let report = { kind: null, text: "", fromFlag: false, sending: false, error: "", ref: "" };

function talk(pose, mk, en) {
  return `<div class="talk"><div class="elena">${elena(pose)}</div><div class="bubble"><p class="mk">${esc(mk)}</p><p class="en">${esc(t(en))}</p></div></div>`;
}
function device() {
  const u = navigator.userAgent;
  const b = /Edg\//.test(u) ? "Edge" : /OPR\//.test(u) ? "Opera" : /Firefox\//.test(u) ? "Firefox" : /Chrome\//.test(u) ? "Chrome" : /Safari\//.test(u) ? "Safari" : "a browser";
  const o = /iPhone|iPad/.test(u) ? "iPhone or iPad" : /Android/.test(u) ? "Android" : /Windows/.test(u) ? "Windows" : /Mac OS X/.test(u) ? "Mac" : /Linux/.test(u) ? "Linux" : "";
  return o ? t("{browser} on {system}", { browser: b, system: o }) : b;
}
function where() {
  const rows = [[t("Where"), place.where || t(SCREENS[place.screen] || "The app")]];
  if (place.step) rows.push([t("Step"), `${t("{n} of {total}", { n: place.step, total: place.total })}${place.question ? `: «${place.question}»` : ""}`]);
  rows.push([t("Device"), device()], [t("Account"), t(cloud.current().user ? "Signed in" : "Not signed in")]);
  return rows;
}
function newRef() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(5)), (n) => abc[n % abc.length]).join("");
}

function open(view, opts = {}) {
  lastFocus = document.activeElement;
  hideHint();
  panel.hidden = scrim.hidden = false;
  fab.setAttribute("aria-expanded", "true");
  trail = [];
  current = { view, ...opts };
  render();
}
function close() {
  panel.hidden = scrim.hidden = true;
  fab.setAttribute("aria-expanded", "false");
  (lastFocus && document.contains(lastFocus) ? lastFocus : fab).focus();
}
function go(view, opts = {}) { trail.push(current); current = { view, ...opts }; render(); }
function goBack() { current = trail.pop() || { view: "home" }; render(); }
function startReport(kind = null, fromFlag = false) { report = { kind, text: "", fromFlag, sending: false, error: "", ref: "" }; }

function render() {
  const v = current.view;
  back.hidden = !trail.length || v === "sent";
  if (v === "home") {
    title.textContent = `${t("Help")} · Помош`;
    body.innerHTML = `${talk("wave", "Здраво! Како да ти помогнам?", "Hi! How can I help you?")}
      <button class="hp-choice" type="button" data-go="faq"><span class="hp-ic q" aria-hidden="true">?</span><span><b>${t("Ask a question")} · Прашај</b><small>${t("Answers about the app and about Macedonian")}</small></span><span class="hp-go" aria-hidden="true">›</span></button>
      <button class="hp-choice" type="button" data-go="report"><span class="hp-ic r" aria-hidden="true">!</span><span><b>${t("Report a problem")} · Пријави проблем</b><small>${t("A mistake in a lesson or something that doesn't work")}</small></span><span class="hp-go" aria-hidden="true">›</span></button>`;
  } else if (v === "faq") {
    title.textContent = `${t("Questions")} · Прашања`;
    body.innerHTML = `<input class="search" id="hp-search" type="search" placeholder="${t("Search")} · Барај" aria-label="${t("Search the questions")}">
      <div class="hp-faq" id="hp-list"></div>
      <div class="hp-more"><p class="fine">${t("Didn't find your answer?")}</p><button class="btn small" type="button" data-go="report" data-kind="other">${t("Write to Vilma")} · Пиши ѝ на Вилма</button></div>`;
    const s = document.getElementById("hp-search");
    s.value = current.query || "";
    s.addEventListener("input", () => { current.query = s.value; drawFaq(); });
    drawFaq();
  } else if (v === "answer") {
    const item = FAQ.flatMap((g) => g.items).find((i) => i.id === current.id);
    title.textContent = `${t("Questions")} · Прашања`;
    body.innerHTML = `${talk("think", item.mk, item.q)}<div class="hp-answer"><p>${item.a()}</p></div>
      <div class="hp-helped" id="hp-helped"><span class="fine">${t("Did this help?")}</span><button class="btn small" type="button" data-helped="yes">${t("Yes")} · Да</button><button class="btn small" type="button" data-helped="no">${t("No")} · Не</button></div>`;
  } else if (v === "report") {
    title.textContent = t("Report a problem");
    const intro = report.fromFlag
      ? talk("think", "Нешто не е во ред?", "Something wrong with this question? Tell me what you saw.")
      : talk("think", "Што се случи?", "What happened? Vilma reads every message.");
    body.innerHTML = `${intro}
      <div class="hp-field"><span class="hp-label" id="hp-kind-label">${t("What kind of problem?")}</span>
        <div class="hp-kinds" role="group" aria-labelledby="hp-kind-label">${KINDS.map((k) => `<button class="hp-kind" type="button" data-kind-pick="${k.id}" aria-pressed="${report.kind === k.id}"><b>${t(k.en)}</b><small>${k.mk}</small></button>`).join("")}</div></div>
      <div class="hp-field"><label class="hp-label" for="hp-text">${t("Tell us more")} <span class="fine">${t("(optional)")}</span></label>
        <textarea id="hp-text" maxlength="2000" placeholder="${t("For example: I chose «r» and the app said it was wrong.")}"></textarea></div>
      <div class="hp-context"><span class="eyebrow">${t("Sent with your message")}</span><dl>${where().map(([k, val]) => `<dt>${k}</dt><dd>${esc(val)}</dd>`).join("")}</dl></div>
      <button class="btn primary wide" type="button" id="hp-send" ${report.kind && !report.sending ? "" : "disabled"}>${report.sending ? t("Sending…") : `${t("Send")} · Испрати`}</button>
      <p class="fine" id="hp-msg" role="status">${esc(report.error)}</p>`;
    const box = document.getElementById("hp-text");
    box.value = report.text;
    box.addEventListener("input", () => (report.text = box.value));
  } else if (v === "sent") {
    title.textContent = t("Report a problem");
    body.innerHTML = `<div class="hp-done">${elena("cheer")}<h3>Благодарам!</h3>
      <p class="muted">${t("Thank you! Vilma will read your message and fix the problem as soon as she can.")}</p>
      <p class="fine">${t("Reference")} <b class="hp-ref">${esc(report.ref)}</b></p></div>
      <button class="btn primary wide" type="button" data-close>${t(place.screen === "lesson" ? "Back to the lesson" : "Close")}</button>`;
  }
  const first = body.querySelector(v === "faq" ? "#hp-search" : "button, textarea");
  first?.focus({ preventScroll: true });
}

function drawFaq() {
  const q = (current.query || "").trim().toLowerCase();
  const html = FAQ.map((g) => {
    const items = g.items.filter((i) => !q || `${i.q} ${i.mk} ${i.a()}`.toLowerCase().includes(q));
    return items.length ? `<div class="hp-group"><span class="eyebrow">${g.group}</span>${items.map((i) => `<button class="hp-q" type="button" data-answer="${i.id}"><span>${esc(i.q)}<small>${esc(i.mk)}</small></span><span aria-hidden="true">›</span></button>`).join("")}</div>` : "";
  }).join("");
  document.getElementById("hp-list").innerHTML = html || `<p class="fine">${t("No question matches «{q}». Try another word, or write to Vilma below.", { q: esc(current.query.trim()) })}</p>`;
}

async function send() {
  report.sending = true; report.error = ""; render();
  const ref = newRef();
  const context = { ...place, device: device(), signedIn: !!cloud.current().user, page: location.hash || "#/" };
  const fail = await cloud.sendReport({ ref, kind: report.kind, message: report.text.trim(), context });
  report.sending = false;
  if (fail) { report.error = fail; return render(); }
  report.ref = ref;
  trail = [];
  current = { view: "sent" };
  render();
}

function hideHint() {
  if (!hint) return;
  hint.remove(); hint = null;
  try { localStorage.setItem(HINT_KEY, "1"); } catch {}
}

export function init() {
  document.body.insertAdjacentHTML("beforeend", `
    <button class="hp-fab" id="hp-fab" type="button" aria-haspopup="dialog" aria-expanded="false" aria-controls="hp-panel" aria-label="${t("Help: ask a question or report a problem")}">${elena("wave", { stage: false }).replace('viewBox="0 0 160 200"', 'viewBox="34 26 92 92"')}<span class="hp-badge" aria-hidden="true">?</span></button>
    <div class="hp-scrim" id="hp-scrim" hidden></div>
    <section class="hp-panel" id="hp-panel" role="dialog" aria-modal="true" aria-labelledby="hp-title" hidden>
      <div class="hp-head"><button class="hp-icon" id="hp-back" type="button" aria-label="${t("Back")}" hidden>←</button><h2 id="hp-title">${t("Help")} · Помош</h2><button class="hp-icon" id="hp-close" type="button" aria-label="${t("Close")}">✕</button></div>
      <div class="hp-body" id="hp-body"></div>
    </section>`);
  fab = document.getElementById("hp-fab");
  panel = document.getElementById("hp-panel");
  scrim = document.getElementById("hp-scrim");
  body = document.getElementById("hp-body");
  back = document.getElementById("hp-back");
  title = document.getElementById("hp-title");

  let seen = false;
  try { seen = !!localStorage.getItem(HINT_KEY); } catch {}
  if (!seen) {
    fab.insertAdjacentHTML("beforebegin", `<div class="hp-hint" id="hp-hint">${t("Need help?")} <span>Помош?</span></div>`);
    hint = document.getElementById("hp-hint");
    setTimeout(hideHint, 8000);
  }

  fab.addEventListener("click", () => (panel.hidden ? open("home") : close()));
  document.getElementById("hp-close").addEventListener("click", close);
  scrim.addEventListener("click", close);
  back.addEventListener("click", goBack);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) close(); });
  // The flag next to each question opens the report form, ready for "Wrong answer".
  document.addEventListener("click", (e) => {
    if (!e.target.closest("[data-report]")) return;
    startReport("wrong", true);
    open("report");
  });
  body.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.go) {
      if (b.dataset.go === "report") startReport(b.dataset.kind || null);
      return go(b.dataset.go);
    }
    if (b.dataset.answer) return go("answer", { id: b.dataset.answer });
    if (b.dataset.helped === "yes") { document.getElementById("hp-helped").innerHTML = `<span class="hp-thanks">${t("Great!")} · Супер!</span>`; return; }
    if (b.dataset.helped === "no") {
      document.getElementById("hp-helped").innerHTML = `<span class="fine">${t("Sorry! Vilma can help.")}</span><button class="btn small primary" type="button" data-go="report" data-kind="other">${t("Write to Vilma")}</button>`;
      return;
    }
    if (b.dataset.kindPick) {
      report.kind = b.dataset.kindPick;
      body.querySelectorAll("[data-kind-pick]").forEach((x) => x.setAttribute("aria-pressed", x === b));
      document.getElementById("hp-send").disabled = false;
      return;
    }
    if (b.id === "hp-send") return send();
    if ("close" in b.dataset) close();
  });
}
