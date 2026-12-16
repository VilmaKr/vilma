// Screens and navigation (hash routes): #/ · #/lesson/<id> · #/review · #/notebook · #/test · #/account
// #/vilma is Vilma's private teacher page: nothing links to it and it shows nothing to anyone else.
import { elena, sun, SCENES } from "./art.js";
import { RENDER, SCORED, esc, shuffle } from "./exercises.js";
import * as store from "./store.js";
import * as cloud from "./cloud.js";
import * as help from "./help.js";
import * as stats from "./analytics.js";
import * as install from "./install.js";
import * as i18n from "./i18n.js";
import { t } from "./i18n.js";
import { TOWNS, COMING, LESSONS, lessonById, PLACEMENT } from "../content/course.js";

const view = document.getElementById("view");

// Sign-in wall. "lessons-free": every lesson can be taken without an account; the free account is offered
// at the end of the first lesson (to keep the progress on every device) and is needed for the review and
// the notebook. "after-first-lesson": visitors try the level test and their first lesson, then must
// create an account to go on. "entry": an account is needed before anything. When the sign-in service
// can't be reached (offline), nobody is locked out.
const WALL = "lessons-free";
const freeLesson = () => WALL === "entry" ? null : LESSONS.find((l) => l.townIndex === store.get().startTown && l.index === 0);
const triedFree = () => !!Object.values(store.get().lessons).some((l) => l.done);
function walled(name, arg) {
  const c = cloud.current();
  if (c.user || c.failed || name === "account") return false;
  if (WALL === "entry") return true;
  if (name === "test") return false;
  if (WALL === "lessons-free" && (name === "lesson" || name === "")) return false;
  if (name === "lesson") return triedFree() || arg !== freeLesson()?.id;
  if (name === "") return triedFree();
  return true; // review, notebook
}
const PRAISE = [["Браво!", "Well done!"], ["Одлично!", "Excellent!"], ["Точно!", "Correct!"], ["Супер!", "Great!"], ["Многу добро!", "Very good!"]];
const COMFORT = [["Речиси!", "Almost!"], ["Не баш…", "Not quite…"], ["Ништо страшно!", "No problem!"]];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const sunsHTML = (n, of = 3) => `<span class="suns" aria-label="${t("{n} of {of} suns", { n, of })}">${Array.from({ length: of }, (_, i) => sun(i < n)).join("")}</span>`;

// Every word taught in a "learn" step, for review questions and distractors.
const VOCAB = LESSONS.flatMap((l) => l.steps.filter((s) => s.t === "learn").map((s) => ({ id: "w:" + s.mk, mk: s.mk, en: s.en, pic: s.pic, ex: s.ex })));

/* ---------- helpers ---------- */
function unlocked(lesson) {
  const st = store.get();
  if (lesson.townIndex < st.startTown) return true;
  if (lesson.townIndex === st.startTown && lesson.index === 0) return true;
  const i = LESSONS.indexOf(lesson);
  return i === 0 || !!st.lessons[LESSONS[i - 1].id]?.done;
}
function nextLesson() {
  const st = store.get();
  const open = (l) => unlocked(l) && !st.lessons[l.id]?.done;
  // After the level test, continue from the starting town; earlier towns stay open for review.
  return LESSONS.find((l) => l.townIndex >= st.startTown && open(l)) || LESSONS.find(open) || null;
}
function setNav(route) {
  document.querySelectorAll(".nav a").forEach((a) => a.classList.toggle("on", a.dataset.r === route));
  const due = store.dueCards().length;
  const badge = document.getElementById("due-badge");
  badge.textContent = due;
  badge.hidden = !due;
  document.getElementById("sun-count").textContent = store.totalSuns();
  // The account is a round icon in the top bar: a little green tick once signed in.
  const acct = document.getElementById("account-link");
  const label = t(cloud.current().user ? "Your account" : "Sign in");
  acct.classList.toggle("on", route === "account");
  acct.classList.toggle("in", !!cloud.current().user);
  acct.setAttribute("aria-label", label);
  acct.title = label;
}
// "Next review in 3 days.", in the student's language.
const nextReview = (n) => (n > 1 ? t("Next review in {n} days.", { n }) : t("Next review in 1 day."));
// Where a report comes from: in English, for Vilma.
const lessonName = (L) => `${L.town.en} · Lesson ${L.index + 1} · ${L.mk} (${L.en})`;
// Small flag next to the progress bar: opens the help button's report form for this question.
const FLAG = `<button type="button" class="hp-flag" data-report aria-label="${t("Report a problem with this question")}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 15V2M3 2h8l-1.5 3L11 8H3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></svg><span>${t("Report")}</span></button>`;
function talk(pose, mk, en) {
  return `<div class="talk"><div class="elena">${elena(pose)}</div><div class="bubble">${mk ? `<p class="mk">${esc(mk)}</p>` : ""}<p class="en">${esc(t(en))}</p></div></div>`;
}

/* ---------- home: the journey ---------- */
function home() {
  setNav("home");
  const st = store.get();
  const nl = nextLesson();
  const town = nl ? nl.town : TOWNS[TOWNS.length - 1];
  const due = store.dueCards().length;
  const nextIn = store.nextDueIn();
  const words = store.words().length;
  const fresh = !Object.keys(st.lessons).length && st.level == null;
  view.innerHTML = `
  <div class="hero"><div class="scene-wrap">${SCENES[town.id]()}<div class="elena">${elena(nl ? "joy" : "cheer", { stage: false })}</div></div>
    <div class="tag"><span class="eyebrow">${nl ? t("Town {n} · now", { n: nl.townIndex + 1 }) : t("Journey complete")}</span><b>${esc(town.mk)} · ${esc(t(town.en))}</b><span class="fine">${esc(t(town.line.en))}</span></div></div>
  <div class="stack" style="margin-top:16px">
    <div class="stats">
      <div class="stat"><b>${st.level || "A1"}</b><span>${t("level")}</span></div>
      <div class="stat"><b>${store.totalSuns()}</b><span>${t("suns")}</span></div>
      <div class="stat"><b>${store.streakNow()}</b><span>${t("day streak")}</span></div>
      <div class="stat"><b>${words}</b><span>${t("words")}</span></div>
    </div>
    ${fresh ? `<div class="card">${talk("wave", "Здраво! Јас сум Елена.", "Hi! I'm Elena, and I'm spending the summer travelling around Macedonia. Come with me! New to Macedonian? Start in Skopje. Already know some? Take the 2-minute level test.")}
      <div class="row"><a class="btn primary" href="#/lesson/${LESSONS[0].id}">${t("Start in {town}", { town: t("Skopje") })}</a><a class="btn" href="#/test">${t("Take the level test")}</a></div></div>` : ""}
    ${nl && !fresh ? `<div class="card"><div class="row between"><div><p class="eyebrow">${t("Next lesson · about {n} min", { n: nl.minutes })}</p><h2>${esc(nl.mk)} · ${esc(t(nl.en))}</h2><p class="muted">${esc(t(nl.goal))}</p></div><a class="btn primary" href="#/lesson/${nl.id}">${t("Continue")}</a></div></div>` : ""}
    ${!fresh ? `<div class="card review-card"><div class="elena">${elena(due ? "think" : "joy")}</div><div><h3>${due ? (due > 1 ? t("{n} things to review today", { n: due }) : t("1 thing to review today")) : t("Nothing to review today")}</h3>
      <p class="fine">${due ? t("Words and questions come back just before you'd forget them: after 1 day, then 2, 4, 7, 15 and 30.") : nextIn ? nextReview(nextIn) : t("Finish a lesson and its words will come back here tomorrow.")}</p></div>
      ${due ? `<a class="btn primary" href="#/review">${t("Review")}</a>` : ""}</div>` : ""}
    ${TOWNS.map((t, ti) => townBlock(t, ti)).join("")}
    ${COMING.map((c) => `<div class="card town locked"><div class="town-head"><div class="thumb">${SCENES[c.id] ? SCENES[c.id]() : ""}</div><div><p class="eyebrow">${t("Coming soon")}</p><h2>${esc(c.mk)} · ${esc(t(c.en))}</h2><p class="muted">${esc(t(c.line.en))}</p></div></div></div>`).join("")}
    <p class="fine">${savedLine()}</p>
  </div>`;
}
function townBlock(town, ti) {
  const st = store.get();
  const anyOpen = town.lessons.some((l) => unlocked(LESSONS.find((x) => x.id === l.id)));
  return `<section class="card town ${anyOpen ? "" : "locked"}" aria-label="${esc(t(town.en))}">
    <div class="town-head"><div class="thumb">${SCENES[town.id]()}</div><div><p class="eyebrow">${t("Town {n} · {level}", { n: ti + 1, level: town.level })}</p><h2>${esc(town.mk)} · ${esc(t(town.en))}</h2><p class="muted">${esc(town.line.mk)} ${esc(t(town.line.en))}</p></div></div>
    <div class="stops">${town.lessons.map((l0, li) => {
      const l = lessonById(l0.id);
      const open = unlocked(l), res = st.lessons[l.id], isNext = nextLesson()?.id === l.id;
      return open
        ? `<a class="stop ${isNext ? "next" : ""}" href="#/lesson/${l.id}"><span class="top"><span class="num">${t("Stop {n}", { n: ti * 3 + li + 1 })}</span>${res ? sunsHTML(res.suns) : isNext ? `<span class="chip lake">${t("Next")}</span>` : ""}</span><b>${esc(l.mk)}</b><small>${esc(t(l.en))}</small></a>`
        : `<div class="stop locked" aria-disabled="true"><span class="top"><span class="num">${t("Stop {n}", { n: ti * 3 + li + 1 })}</span><span class="chip lake">${t("Locked")}</span></span><b>${esc(l.mk)}</b><small>${esc(t(l.en))}</small></div>`;
    }).join("")}</div></section>`;
}

/* ---------- a lesson ---------- */
function lesson(id) {
  const L = lessonById(id);
  if (!L) return (location.hash = "#/");
  if (!unlocked(L)) return (location.hash = "#/");
  setNav("");
  help.setPlace({ screen: "lesson", where: lessonName(L), lesson: L.id });
  view.innerHTML = `<div class="stack" style="margin-top:16px"><div class="hero"><div class="scene-wrap">${SCENES[L.town.id]()}<div class="elena">${elena(L.intro.pose, { stage: false })}</div></div>
    <div class="tag"><span class="eyebrow">${esc(t("{town} · about {n} min", { town: t(L.town.en), n: L.minutes }))}</span><b>${esc(L.mk)}</b><span class="fine">${esc(t(L.en))}</span></div></div>
    <div class="card">${talk(L.intro.pose, L.intro.mk, L.intro.en)}<p><b>${t("Goal:")}</b> ${esc(t(L.goal))}</p>
    <div class="row"><button type="button" class="btn primary" id="go">${t("Start")}</button><a class="btn ghost" href="#/">${t("Back to the journey")}</a></div></div></div>`;
  document.getElementById("go").addEventListener("click", () => run(L));
}

function run(L, opts = {}) {
  const queue = opts.queue || L.steps.map((s, i) => ({ step: s, i, lesson: L }));
  const scoredTotal = queue.filter((q) => SCORED.has(q.step.t)).length;
  let pos = 0, firstRight = 0, retries = [];
  const firstTry = new Set();
  const newWords = [];

  const frame = () => {
    const total = queue.length + retries.length;
    view.innerHTML = `<div class="lessonbar"><a class="btn ghost small" href="#/" aria-label="${t("Leave the lesson")}">✕</a><div class="track" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${pos}"><div class="fill" style="width:${Math.round((pos / total) * 100)}%"></div></div><span class="pill">${sun(true)} ${firstRight}</span>${FLAG}</div>
      <div id="step"></div><div id="sheet"></div>`;
  };

  const show = () => {
    if (pos >= queue.length) {
      if (retries.length) { queue.push(...retries); retries = []; }
      else return finish();
    }
    frame();
    const cur = queue[pos];
    const from = cur.lesson.town ? lessonName(cur.lesson) : "Word review";
    help.setPlace({ screen: opts.queue ? "review" : "lesson", where: opts.queue ? `Review · ${from}` : from, lesson: cur.lesson.id, item: cur.i,
      step: pos + 1, total: queue.length + retries.length, question: String(cur.step.q || cur.step.mk || cur.step.en || "").slice(0, 140) });
    const host = document.getElementById("step");
    const ctx = {
      story: (sid) => cur.lesson.stories[sid],
      next: () => {
        if (cur.step.t === "learn") { store.addWord("w:" + cur.step.mk, { mk: cur.step.mk, en: cur.step.en, pic: cur.step.pic }); newWords.push(cur.step); }
        pos++; show();
      },
      answer: (ok, info) => {
        const key = cur.lesson.id + ":" + cur.i;
        const first = !firstTry.has(key);
        firstTry.add(key);
        if (first && ok) {
          firstRight++;
          const pill = document.querySelector(".lessonbar .pill");
          if (pill) pill.innerHTML = `${sun(true)} ${firstRight}`;
        }
        if (opts.onAnswer) opts.onAnswer(cur, ok);
        else store.seeCard("i:" + key, "item", { lesson: cur.lesson.id, index: cur.i }, ok);
        if (!ok && first && !opts.noRetry) retries.push(cur);
        feedback(ok, info);
      },
    };
    RENDER[cur.step.t](cur.step, host, ctx);
  };

  const feedback = (ok, info) => {
    const [mk, en] = ok ? pick(PRAISE) : pick(COMFORT);
    const sheet = document.getElementById("sheet");
    sheet.innerHTML = `<div class="sheet ${ok ? "good" : "bad"}" role="status"><div class="fb"><div>${elena(ok ? "cheer" : "oops")}</div><div>
      <p class="fb-head">${mk} <span class="fine">${t(en)}</span></p>
      ${!ok && info.answer ? `<p>${t("Answer:")} <span class="ans">${esc(info.answer)}</span></p>` : ""}
      ${info.why ? `<p class="fine">${esc(info.why)}</p>` : ""}
      ${!ok && !opts.noRetry ? `<p class="fine">${t("This one comes back at the end of the lesson, and again in your reviews.")}</p>` : ""}
    </div></div><button type="button" class="btn ${ok ? "primary" : ""} wide" id="cont">${t("Continue")}</button></div>`;
    const c = document.getElementById("cont");
    c.focus();
    c.addEventListener("click", () => { pos++; show(); });
  };

  const finish = () => {
    help.setPlace(opts.queue ? { screen: "review", where: "Review · finished" } : { screen: "lesson", where: `${lessonName(L)} · finished`, lesson: L.id });
    const score = scoredTotal ? firstRight / scoredTotal : 1;
    if (opts.onFinish) return opts.onFinish(score, firstRight, scoredTotal);
    const suns = store.lessonResult(L.id, score);
    stats.track("lesson_completed", { lesson: L.id, town: L.town.en, suns, score: Math.round(score * 100) });
    const nl = nextLesson();
    // Visitors without an account: the first lesson is the free one, so the only way on is to sign up.
    // The sign-up buttons come right under the result, with no extra step.
    if (walled("lesson", nl?.id)) {
      signupTop = `<div class="result" style="padding-block:0"><p class="eyebrow">${esc(t("{town} · lesson complete", { town: t(L.town.en) }))}</p>
        <div class="bigsuns">${sunsHTML(suns)}</div><p class="muted">${t("{n} of {total} right on the first try.", { n: firstRight, total: scoredTotal })}</p></div>`;
      stats.track("wall_shown", { from: "first lesson" });
      window.scrollTo(0, 0);
      return account();
    }
    // The next lesson always comes first. A visitor's first lesson (no account yet): the free account and the
    // newsletter are offered under it, never in its way. After later lessons, visitors only see where their
    // progress is saved.
    const c = cloud.current();
    const visitor = !c.user;
    const firstVisit = visitor && WALL === "lessons-free" && Object.values(store.get().lessons).filter((l) => l.done).length === 1;
    view.innerHTML = `<div class="result"><div class="elena">${elena("cheer")}</div><p class="eyebrow">${esc(t("{town} · lesson complete", { town: t(L.town.en) }))}</p><h1>${suns === 3 ? "Браво! Одлично!" : suns === 2 ? "Многу добро!" : "Добро е!"}</h1>
      <div class="bigsuns">${sunsHTML(suns)}</div><p class="muted">${t("{n} of {total} right on the first try.", { n: firstRight, total: scoredTotal })}</p></div>
      <div class="stack">
        ${nl ? `<a class="btn primary wide big" id="next-lesson" href="#/lesson/${nl.id}">${t("Next lesson")} · ${esc(nl.mk)}</a>` : ""}
        ${firstVisit && !c.failed ? signupCard() : ""}
        ${firstVisit ? newsletterCard() : ""}
        ${newWords.length ? `<div class="card"><h3>${t("New words in your notebook")}</h3><div class="wordgrid">${newWords.map((w) => `<div class="item"><span><b>${esc(w.mk)}</b><br><small>${esc(t(w.en))}</small></span><span aria-hidden="true">${w.pic || ""}</span></div>`).join("")}</div>
        <p class="fine">${t("They'll come back tomorrow in your review, then less and less often as you remember them.")}</p></div>` : ""}
        <div class="row"><a class="btn" href="#/">${t("Back to the journey")}</a>${suns < 3 ? `<a class="btn ghost" href="#/lesson/${L.id}">${t("Try again for 3 suns")}</a>` : ""}</div>
        ${visitor && !firstVisit ? `<p class="fine">${savedLine()}</p>` : ""}
      </div>`;
    document.getElementById("next-lesson")?.addEventListener("click", () => stats.track("next_lesson_clicked", { lesson: L.id, next: nl.id }));
    if (firstVisit) {
      stats.track("newsletter_prompt_shown", { from: "first lesson" });
      newsletterForm("app-first-lesson");
    }
  };

  show();
}

/* ---------- review (spaced repetition) ---------- */
function wordQuestion(card) {
  const w = card.ref;
  const others = shuffle(VOCAB.filter((v) => v.mk !== w.mk));
  const en = t(w.en);
  if (card.box >= 2) return { t: "type", en: t("Write in Macedonian: {w}", { w: en }), a: w.mk.split(" · ").map((x) => x.replace(/[!?.]/g, "")), why: `${w.mk} = ${en}` };
  if (Math.random() < 0.5) return { t: "mc", pic: w.pic, q: w.mk, en: "What does it mean?", o: [w.en, ...others.slice(0, 3).map((v) => v.en)], why: `${w.mk} = ${en}` };
  return { t: "mc", pic: w.pic, q: en, en: "How do you say it in Macedonian?", o: [w.mk, ...others.slice(0, 3).map((v) => v.mk)], why: `${en} = ${w.mk}` };
}
function review() {
  setNav("review");
  const due = store.dueCards().sort((a, b) => a.box - b.box || b.wrong - a.wrong).slice(0, 15);
  if (!due.length) {
    const n = store.nextDueIn();
    view.innerHTML = `<div class="result"><div class="elena">${elena("joy")}</div><h1>Нема ништо денес!</h1><p class="muted">${t("Nothing to review today.")} ${n ? nextReview(n) : t("Finish a lesson first: its words come back here tomorrow.")}</p><a class="btn primary" href="#/">${t("Back to the journey")}</a></div>`;
    return;
  }
  const queue = due.map((c) => {
    if (c.kind === "word") return { card: c, step: wordQuestion(c), i: c.id, lesson: { id: "review", stories: {} } };
    const L = lessonById(c.ref.lesson);
    return L && L.steps[c.ref.index] ? { card: c, step: L.steps[c.ref.index], i: c.ref.index, lesson: L } : null;
  }).filter(Boolean);
  view.innerHTML = `<div class="stack" style="margin-top:16px"><div class="card">${talk("think", "Ајде да повториме!", queue.length > 1 ? t("Let's review! {n} things you learned before. Each right answer pushes it further into the future; a wrong one brings it back tomorrow.", { n: queue.length }) : t("Let's review! 1 thing you learned before. Each right answer pushes it further into the future; a wrong one brings it back tomorrow."))}
    <button type="button" class="btn primary" id="go">${t("Start the review")}</button></div></div>`;
  document.getElementById("go").addEventListener("click", () => run({ id: "review", town: TOWNS[0] }, {
    queue, noRetry: true,
    onAnswer: (cur, ok) => store.seeCard(cur.card.id, cur.card.kind, cur.card.ref, ok),
    onFinish: (score, right, total) => {
      store.touchStreak();
      stats.track("review_completed", { questions: total, remembered: right });
      const n = store.nextDueIn();
      view.innerHTML = `<div class="result"><div class="elena">${elena(score >= 0.7 ? "cheer" : "joy")}</div><h1>${score >= 0.7 ? "Одлично!" : "Добра работа!"}</h1><p class="muted">${t("{n} of {total} remembered.", { n: right, total })}${n ? " " + nextReview(n) : ""}</p><a class="btn primary" href="#/">${t("Back to the journey")}</a></div>`;
      setNav("review");
    },
  }));
}

/* ---------- notebook ---------- */
function notebook() {
  setNav("notebook");
  const mine = store.words();
  const draw = (f = "") => {
    const list = mine.filter((w) => !f || w.ref.mk.toLowerCase().includes(f) || w.ref.en.toLowerCase().includes(f) || t(w.ref.en).toLowerCase().includes(f)).sort((a, b) => a.ref.mk.localeCompare(b.ref.mk, "mk"));
    document.getElementById("words").innerHTML = list.length
      ? list.map((w) => `<div class="item"><span><b>${esc(w.ref.mk)}</b> <span aria-hidden="true">${w.ref.pic || ""}</span><br><small>${esc(t(w.ref.en))}</small></span><span class="strength" aria-label="${t("Memory {n} of 5", { n: w.box })}">${[1, 2, 3, 4, 5].map((n) => `<i class="${w.box >= n ? "on" : ""}"></i>`).join("")}</span></div>`).join("")
      : `<p class="muted">${t(mine.length ? "No word matches." : "Your notebook is empty. Every new word from a lesson lands here.")}</p>`;
  };
  view.innerHTML = `<div class="stack" style="margin-top:16px"><div class="row between"><div><p class="eyebrow">Мојата тетратка</p><h1>${t("My notebook")}</h1></div><span class="pill">${t("{n} words", { n: mine.length })}</span></div>
    <input class="search" id="nb-search" type="search" placeholder="${t("Search in Macedonian or English")}" aria-label="${t("Search words")}">
    <p class="fine">${t("The dots show how well you know each word. They fill up as you get it right in your reviews.")}</p>
    <div class="wordgrid" id="words"></div></div>`;
  draw();
  document.getElementById("nb-search").addEventListener("input", (e) => draw(e.target.value.trim().toLowerCase()));
}

/* ---------- account ---------- */
function savedLine() {
  const c = cloud.current();
  if (c.user) return t("Your progress is saved to your account ({email}).", { email: esc(c.user.email || t("signed in")) });
  return t('Your progress is saved in this browser only. <a href="#/account">Sign in</a> to keep it on every device.');
}
// Under a visitor's first lesson: the free account, without pressure (the next lesson stays first).
const signupCard = () => `<div class="card">${talk("cheer", "Зачувај го напредокот!", "Create a free account to keep your progress: your suns, words and reviews follow you on every device. It takes a few seconds, no password needed.")}
  <div class="row"><a class="btn" href="#/account">${t("Create my free account")}</a></div>
  <p class="fine">${t("Or go on without an account: your progress stays in this browser.")}</p></div>`;

// "A Macedonian word, every Tuesday": the same newsletter as on the site, sent through the site's Worker
// to Brevo, with a confirmation e-mail (people join only after clicking the link in it).
const NEWSLETTER = "https://macedonianwithvilma.com/api/newsletter";
const newsletterCard = () => `<div class="card"><p class="eyebrow">${t("Free · every Tuesday")}</p><h3>${t("A Macedonian word, every Tuesday")}</h3>
  <p class="muted">${t("One word or phrase a week, how to say it and a real sentence to use. A 2-minute read.")}${i18n.lang === "en" ? "" : " " + t("The e-mails are in English.")}</p>
  <form class="stack" id="nl-form" novalidate>
    <label class="trap" aria-hidden="true">Website <input type="text" name="website" tabindex="-1" autocomplete="off"></label>
    <input class="search" name="firstName" type="text" autocomplete="given-name" maxlength="60" placeholder="${t("First name (optional)")}" aria-label="${t("First name (optional)")}">
    <input class="search" name="email" type="email" autocomplete="email" inputmode="email" maxlength="200" placeholder="${t("Your e-mail")}" aria-label="${t("Your e-mail")}" required>
    <button type="submit" class="btn wide">${t("Send me my first word")}</button>
    <p class="fine" id="nl-msg" role="status">${t('Only for this newsletter. Unsubscribe in one click. <a href="privacy.html#newsletter">Privacy policy</a>')}</p>
  </form></div>`;
function newsletterForm(place) {
  const form = document.getElementById("nl-form");
  if (!form) return;
  const msg = document.getElementById("nl-msg"), btn = form.querySelector("button");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const email = String(data.email || "").trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { msg.textContent = t("Please write your full e-mail address, like name@example.com."); form.elements.email.focus(); return; }
    btn.disabled = true; msg.textContent = t("Sending…");
    try {
      const res = await fetch(NEWSLETTER, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...data, email, lang: i18n.lang, place }) });
      if (!res.ok) throw new Error(String(res.status));
      form.querySelectorAll("input, button").forEach((el) => (el.style.display = "none"));
      msg.textContent = t("Almost done! Open your inbox and click the link to confirm.");
      stats.track("newsletter_signup", { place });
    } catch (err) {
      msg.textContent = t("Something went wrong. Please try again in a moment.");
      btn.disabled = false;
    }
  });
}

let sentTo = null; // e-mail the sign-in link was just sent to
let signupTop = ""; // the lesson result shown above the sign-up buttons, right after the free lesson
function account() {
  setNav("account");
  const c = cloud.current();
  if (c.user) {
    const st = { syncing: ["lake", t("Saving…")], saved: ["good", t("Saved ✓")], error: ["poppy", t("Not saved yet: we'll try again")], off: ["lake", "…"] }[c.status];
    view.innerHTML = `<div class="stack" style="margin-top:16px"><div class="card">${talk("cheer", "Добредојде!", "Welcome! Your suns, words and reviews are saved to your account. Sign in with the same account on your phone, tablet or computer and you'll find them there.")}
      <div class="soft"><p class="eyebrow">Твојата сметка · ${t("your account")}</p><div class="row between"><b>${esc(c.user.email || "")}</b><span class="chip ${st[0]}">${st[1]}</span></div></div>
      <div class="row"><a class="btn primary" href="#/">${t("Back to the journey")}</a><button type="button" class="btn ghost" id="out">${t("Sign out")}</button></div>
      <p class="fine" id="out-msg">${t("Signing out clears this device. Your progress stays safe in your account.")}</p>
      <p class="fine">${t('To see or delete your data, see the <a href="privacy.html">privacy policy</a>.')}</p></div></div>`;
    document.getElementById("out").addEventListener("click", async (e) => {
      e.target.disabled = true;
      const err = await cloud.signOut();
      if (err) { e.target.disabled = false; document.getElementById("out-msg").textContent = err; }
      else location.hash = "#/";
    });
    return;
  }
  if (sentTo) {
    view.innerHTML = `<div class="stack" style="margin-top:16px"><div class="card">${talk("joy", "Провери ја поштата!", t("Check your inbox! We sent a sign-in link to {email}. Open it on the device where you want to learn. Nothing there after a minute? Look in your spam folder.", { email: sentTo }))}
      <form class="stack" id="code-form" novalidate>
        <label for="code"><b>${t("Or type the code from the e-mail")}</b> <span class="fine">· или внеси го кодот</span></label>
        <input class="search" id="code" type="text" autocomplete="one-time-code" inputmode="numeric" maxlength="10" placeholder="123456">
        <button type="submit" class="btn primary wide">${t("Sign in")}</button>
        <p class="fine" id="code-msg" role="status">${t("Handy if you use Elena as an app on your phone: the link opens in your browser, the code works right here.")}</p>
      </form>
      <div class="row"><button type="button" class="btn" id="again">${t("Use another e-mail")}</button><a class="btn ghost" href="#/">${t("Back to the journey")}</a></div></div></div>`;
    document.getElementById("again").addEventListener("click", () => { sentTo = null; account(); });
    document.getElementById("code-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const code = document.getElementById("code").value.replace(/\D/g, ""), msg = document.getElementById("code-msg"), btn = e.target.querySelector("button");
      if (code.length < 6) { msg.textContent = t("Please type the whole code from the e-mail."); return; }
      btn.disabled = true; msg.textContent = t("Checking…");
      const fail = await cloud.verifyCode(sentTo, code);
      btn.disabled = false;
      if (fail) { msg.textContent = fail; return; }
      sentTo = null; // signed in: the account screen is drawn again by cloud.onChange
    });
    return;
  }
  const typed = document.getElementById("mail")?.value || "";
  const err = c.linkError ? t("This sign-in link has expired or was already used. Ask for a new one below.") : "";
  const hello = triedFree() && WALL === "lessons-free"
    ? talk("cheer", "Зачувај го напредокот!", "Create your free account to keep your suns and words on every device, and to review them just before you forget. It takes a few seconds, no password needed. Already have an account? Sign in the same way.")
    : triedFree()
    ? talk("cheer", "Браво! Продолжи со мене!", "Well done! Create your free account to keep your suns and words and go on with the journey. It takes a few seconds, no password needed. Already have an account? Sign in the same way.")
    : talk("wave", "Здраво! Јас сум Елена.", "Hi! I'm Elena. Create your free account to learn Macedonian with me: your suns, words and reviews follow you on every device. No password needed. Already have an account? Sign in the same way.");
  view.innerHTML = `<div class="stack" style="margin-top:16px">${signupTop}<div class="card">${hello}
    ${c.failed ? `<p class="fine">${t("Signing in needs an internet connection. Your progress is still saved in this browser.")}</p>` : ""}
    ${c.google ? `<button type="button" class="btn wide" id="google"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.8 6.1C12.3 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.7-4.1-13.6-9.8l-7.8 6.1C6.6 42.6 14.6 48 24 48z"/></svg>${t("Continue with Google")}</button>
      ${cloud.EMAIL_READY ? `<p class="fine" style="text-align:center">${t("or")}</p>` : ""}` : ""}
    ${cloud.EMAIL_READY ? `<form class="stack" id="mail-form" novalidate>
      <label for="mail"><b>${t("Your e-mail")}</b> <span class="fine">· твојата е-пошта</span></label>
      <input class="search" id="mail" type="email" autocomplete="email" inputmode="email" placeholder="name@example.com" required>
      <button type="submit" class="btn primary wide" ${c.ready ? "" : "disabled"}>${t("Send me a sign-in link")}</button>
      <p class="fine" id="mail-msg" role="status">${err || t("We e-mail you a link: click it and you're in. It works once, within an hour.")}</p>
    </form>` : c.google || c.failed ? "" : c.checked ? `<p class="fine">${t("Signing in will open here very soon. Your progress is still saved in this browser.")}</p>` : `<p class="fine">${t("One moment…")}</p>`}
    <p class="fine">${t('We keep only your e-mail and your progress. <a href="privacy.html">Privacy policy</a>')}</p></div></div>`;
  if (document.getElementById("mail")) document.getElementById("mail").value = typed;
  document.getElementById("google")?.addEventListener("click", () => cloud.google());
  document.getElementById("mail-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = document.getElementById("mail"), msg = document.getElementById("mail-msg"), btn = e.target.querySelector("button");
    const email = input.value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { msg.textContent = t("Please write your full e-mail address, like name@example.com."); input.focus(); return; }
    btn.disabled = true; msg.textContent = t("Sending…");
    const fail = await cloud.sendLink(email);
    btn.disabled = false;
    if (fail) { msg.textContent = fail; return; }
    sentTo = email;
    account();
  });
}

/* ---------- level test ---------- */
function test() {
  setNav("test");
  let i = 0, miss = 0;
  const right = TOWNS.map(() => 0);
  const ask = () => {
    if (i >= PLACEMENT.length || miss >= 2) return done();
    const q = PLACEMENT[i];
    help.setPlace({ screen: "test", where: "Level test", step: i + 1, total: PLACEMENT.length, question: q.q });
    const opts = shuffle(q.o.map((t, k) => ({ t, ok: k === 0 })));
    view.innerHTML = `<div class="stack" style="margin-top:16px"><div class="lessonbar"><a class="btn ghost small" href="#/" aria-label="${t("Leave the test")}">✕</a><div class="track"><div class="fill" style="width:${Math.round((i / PLACEMENT.length) * 100)}%"></div></div><span class="pill">${i + 1} / ${PLACEMENT.length}</span>${FLAG}</div>
      <div class="qcard">${talk(i === 0 ? "wave" : "think", q.q, q.en)}<div class="opts ${q.o.some((o) => o.length > 22) ? "long" : ""}">${opts.map((o, k) => `<button type="button" class="opt" data-k="${k}">${esc(t(o.t))}</button>`).join("")}</div>
      <p class="fine">${t("No pressure: if you don't know, pick any answer. Two mistakes end the test.")}</p></div></div>`;
    view.querySelectorAll(".opt").forEach((b) => b.addEventListener("click", () => {
      if (opts[+b.dataset.k].ok) right[q.town]++; else miss++;
      i++; ask();
    }));
  };
  const done = () => {
    let start = 0;
    while (start < TOWNS.length && right[start] === PLACEMENT.filter((q) => q.town === start).length) start++;
    start = Math.min(start, TOWNS.length - 1);
    store.setLevel("A1", start);
    const town = TOWNS[start];
    stats.track("level_test_completed", { start: town.en });
    view.innerHTML = `<div class="result"><div class="elena">${elena("cheer")}</div><p class="eyebrow">Твоето ниво · ${t("your level")}</p><h1>A1 · ${esc(town.mk)}</h1>
      <p class="muted" style="max-width:52ch">${start === 0 ? t("Let's start at the very beginning, in Skopje. You'll be reading signs by the end of the first lesson!") : t("You already know the basics, so your journey starts in {town}. The earlier towns stay open if you want to review them.", { town: esc(t(town.en)) })}</p>
      <div class="row" style="justify-content:center"><a class="btn primary" href="#/lesson/${town.lessons[0].id}">${t("Start in {town}", { town: esc(t(town.en)) })}</a><a class="btn" href="#/">${t("See the journey")}</a></div></div>`;
  };
  view.innerHTML = `<div class="stack" style="margin-top:16px"><div class="card">${talk("wave", "Колку знаеш?", "How much do you already know? Thirteen quick questions, getting harder. Two mistakes and we stop: that's your starting point.")}
    <div class="row"><button type="button" class="btn primary" id="go">${t("Start the test")}</button><a class="btn ghost" href="#/">${t("Not now")}</a></div></div></div>`;
  document.getElementById("go").addEventListener("click", ask);
}

/* ---------- router ---------- */
function route() {
  const h = location.hash.replace(/^#\/?/, "");
  const [name, arg] = h.split("/");
  window.scrollTo(0, 0);
  signupTop = "";
  help.setPlace({ screen: ["lesson", "review", "notebook", "test", "account"].includes(name) ? name : "home" });
  if (name === "vilma") return import("./teacher.js").then((t) => t.show(view));
  stats.page(name || "home");
  const c = cloud.current();
  // A returning student's session takes a moment to load: wait rather than flash the sign-up screen.
  if (!c.known && walled(name, arg)) {
    setNav(name);
    view.innerHTML = `<div class="result"><div class="elena">${elena("joy")}</div><p class="muted">${t("One moment…")} · Само момент…</p></div>`;
    return;
  }
  if (walled(name, arg)) { stats.track("wall_shown", { from: name || "home" }); return account(); }
  if (name === "lesson" && arg) lesson(arg);
  else if (name === "review") review();
  else if (name === "notebook") notebook();
  else if (name === "test") test();
  else if (name === "account") account();
  else home();
}
window.addEventListener("hashchange", route);
document.getElementById("brand-elena").innerHTML = elena("joy");
route();
// Account changes refresh the nav, and the screens that show the account (never a lesson in progress).
// Signing in or out opens or closes the wall, so the whole screen is drawn again then.
let who = `${cloud.current().known}:${cloud.current().user?.id}`;
cloud.onChange(() => {
  const [name, arg] = location.hash.replace(/^#\/?/, "").split("/");
  const now = `${cloud.current().known}:${cloud.current().user?.id}`;
  if (now !== who) { who = now; if (name !== "vilma") return route(); }
  if (name === "account" || (name !== "vilma" && cloud.current().known && walled(name, arg))) account();
  else if (name === "") home();
  else setNav(name);
});
i18n.init((to) => stats.track("language_changed", { from: i18n.lang, to }));
cloud.init();
help.init();
stats.init();
install.init();

// Light or dark: follows the device until the student picks one with the moon/sun button.
const themeBtn = document.getElementById("theme");
function showTheme() {
  const dark = document.documentElement.dataset.theme === "dark" || (!document.documentElement.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);
  // Outlined sun and moon, so they don't look like the suns students earn.
  themeBtn.innerHTML = dark
    ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`
    : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>`;
  themeBtn.setAttribute("aria-label", t(dark ? "Switch to light mode" : "Switch to dark mode"));
  themeBtn.title = t(dark ? "Light mode" : "Dark mode");
  document.querySelector('meta[name="theme-color"]').content = dark ? "#0D1922" : "#1C5D86";
  return dark;
}
themeBtn.addEventListener("click", () => {
  const next = showTheme() ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem("elena-theme", next); } catch (e) { /* not saved: fine for this visit */ }
  showTheme();
});
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", showTheme);
showTheme();
