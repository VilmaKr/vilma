// Vilma's private teacher page (#/vilma). Nothing in the app links here. The data comes from Supabase
// functions that answer only to the accounts in public.teachers; anyone else is sent back to the journey,
// as if the page didn't exist. Written in French: only Vilma reads it.
import { esc } from "./exercises.js";
import * as cloud from "./cloud.js";
import { today } from "./store.js";
import { TOWNS, LESSONS, lessonById } from "../content/course.js";

const POSTHOG = "https://eu.posthog.com/project/312251";
const KINDS = { wrong: "Mauvaise réponse", typo: "Faute d'orthographe", broken: "Quelque chose ne marche pas", other: "Autre ou question" };
const DAY = 86400000;

// Wait until the sign-in library knows who is here (it can take a few seconds on a first visit).
const settled = () => new Promise((done) => {
  const ok = () => { const c = cloud.current(); return c.failed || (c.ready && c.known); };
  if (ok()) return done();
  const t = setInterval(() => { if (ok()) { clearInterval(t); done(); } }, 100);
});
const away = () => location.replace("#/");

const rel = new Intl.RelativeTimeFormat("fr", { numeric: "auto" });
function ago(iso) {
  if (!iso) return "jamais";
  const d = Math.round((new Date(iso) - Date.now()) / DAY);
  if (d === 0) {
    const h = Math.round((new Date(iso) - Date.now()) / 3600000);
    return h === 0 ? "à l'instant" : rel.format(h, "hour");
  }
  return Math.abs(d) < 31 ? rel.format(d, "day") : new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}
const day = (iso) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
const recent = (iso, days) => iso && Date.now() - new Date(iso) < days * DAY;
const when = (iso) => iso ? new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "jamais";
// The app counts days as numbers (store.today()), in the student's own time zone.
const dayNum = (n) => new Date(n * DAY).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const pct = (x) => `${Math.round((x || 0) * 100)} %`;
const lessonName = (l) => l ? `${l.town.mk} ${l.index + 1} · ${l.en}` : "Leçon supprimée";
// A question the app keeps for review: { lesson, index } points to a step of a lesson.
function question(ref) {
  const l = lessonById(ref.lesson), s = l?.steps[ref.index];
  return { lesson: l, text: s ? [s.q, s.en].filter(Boolean).join(" — ") : `Question ${ref.index + 1}` };
}
const tries = (c) => `ratée ${c.wrong} fois sur ${c.seen}`;
// Each student can write anything in their own saved progress. Keep only real numbers where the page expects
// numbers, so a tampered account can't put code in Vilma's page or stop it from loading.
const num = (x, max = 1e6) => Math.min(Math.max(Math.trunc(Number(x)) || 0, 0), max);
const obj = (x) => x && typeof x === "object" ? x : {};
function tidy(d) {
  if (!d) return null; // the database function doesn't send the details yet
  const s = obj(d.streak);
  return {
    level: d.level, startTown: num(d.startTown),
    streak: { count: num(s.count), last: s.last == null ? null : num(s.last) },
    lessons: Object.fromEntries(Object.entries(obj(d.lessons)).map(([id, l]) =>
      [id, { done: obj(l).done === true, suns: num(obj(l).suns, 3), best: Math.min(Math.max(Number(obj(l).best) || 0, 0), 1) }])),
    cards: Object.fromEntries(Object.entries(obj(d.cards)).filter(([, c]) => obj(c).ref && typeof c.ref === "object").map(([id, c]) =>
      [id, { kind: c.kind, box: num(c.box), due: num(c.due), seen: num(c.seen), wrong: num(c.wrong),
        ref: { mk: String(c.ref.mk ?? ""), en: String(c.ref.en ?? ""), lesson: String(c.ref.lesson ?? ""), index: num(c.ref.index) } }])),
  };
}
// Students opened on the page stay open when it redraws.
const opened = new Set();

export async function show(view) {
  document.querySelectorAll(".nav a").forEach((a) => a.classList.remove("on"));
  view.innerHTML = `<div class="result"><p class="muted">One moment…</p></div>`;
  await settled();
  const sb = cloud.client(), me = cloud.current().user;
  if (!sb || !me) return away();
  const { data: ok } = await sb.rpc("is_teacher");
  if (!ok) return away();
  await draw(view, sb, me);
}

async function draw(view, sb, me) {
  const [{ data: people, error: e1 }, { data: reports, error: e2 }] = await Promise.all([sb.rpc("teacher_students"), sb.rpc("teacher_reports")]);
  if (e1 || e2) {
    view.innerHTML = `<div class="card" style="margin-top:16px"><p>Impossible de charger les données pour l'instant. Vérifie ta connexion et recharge la page.</p></div>`;
    return;
  }
  // Vilma has an account too: she is not one of her students.
  const students = people.filter((p) => p.email !== me.email).map((p) => ({ ...p, progress: tidy(p.progress) }));
  const seen = (p) => [p.last_sign_in, p.last_activity].filter(Boolean).sort().pop();
  const open = reports.filter((r) => r.status === "new");

  view.innerHTML = `<div class="stack" style="margin-top:16px">
    <div><p class="eyebrow">Espace prof · visible seulement avec ton compte</p><h1>Mes élèves</h1></div>
    <div class="stats">
      <div class="stat"><b>${students.length}</b><span>élèves inscrits</span></div>
      <div class="stat"><b>${students.filter((p) => recent(p.joined, 7)).length}</b><span>nouveaux (7 jours)</span></div>
      <div class="stat"><b>${students.filter((p) => recent(seen(p), 7)).length}</b><span>venus (7 jours)</span></div>
      <div class="stat"><b>${students.reduce((n, p) => n + p.lessons, 0)}</b><span>leçons finies</span></div>
    </div>
    <div class="card"><h3>Visites et temps passé</h3>
      <p class="muted">Le nombre de visites, le temps passé dans l'app et les leçons abandonnées sont dans PostHog.</p>
      <div class="row"><a class="btn" href="${POSTHOG}" target="_blank" rel="noopener">Ouvrir PostHog</a></div></div>
    <div class="card"><h3>Élèves</h3>
      ${students.length ? `<div class="tipwrap"><table class="tp-table"><thead><tr><th>Élève</th><th>Inscrit</th><th>Dernière visite</th><th class="n">Leçons</th><th class="n">Soleils</th><th class="n">Mots</th></tr></thead><tbody>
        ${students.map((p, i) => `<tr><td><button type="button" class="tp-who" aria-expanded="${opened.has(p.email)}" aria-controls="tp-more-${i}" data-who="${esc(p.email)}"><b>${esc(p.email || "?")}</b><small>${p.provider === "google" ? "Google" : "E-mail"}${p.level ? ` · niveau ${esc(p.level)}` : ""}</small></button></td>
          <td>${day(p.joined)}</td><td>${ago(seen(p))}</td><td class="n">${p.lessons}</td><td class="n">${p.suns}</td><td class="n">${p.words}</td></tr>
          <tr class="tp-more" id="tp-more-${i}"${opened.has(p.email) ? "" : " hidden"}><td colspan="6">${detail(p)}</td></tr>`).join("")}
      </tbody></table></div><p class="muted">Clique sur un élève pour voir ce qu'il a fait.</p>` : `<p class="muted">Personne ne s'est encore inscrit.</p>`}</div>
    ${hard(students)}
    <div class="card"><h3>Messages du bouton d'aide ${open.length ? `<span class="chip poppy">${open.length} à lire</span>` : ""}</h3>
      ${reports.length ? reports.map((r) => {
        const c = r.context || {};
        const where = [c.where, c.step ? `étape ${c.step}/${c.total}${c.question ? ` : « ${c.question} »` : ""}` : "", c.device].filter(Boolean).join(" · ");
        return `<div class="tp-report"><div class="row between"><b>${esc(KINDS[r.kind] || r.kind)}</b><span class="chip ${r.status === "new" ? "poppy" : "good"}">${r.status === "new" ? "À lire" : "Réglé"}</span></div>
          ${r.message ? `<p>${esc(r.message)}</p>` : ""}
          <p class="ctx">${esc(ago(r.created_at))} · ${esc(r.email || "sans compte")} · code ${esc(r.ref)}${where ? `<br>${esc(where)}` : ""}</p>
          <div><button type="button" class="btn small ${r.status === "new" ? "" : "ghost"}" data-id="${r.id}" data-to="${r.status === "new" ? "done" : "new"}">${r.status === "new" ? "Marquer comme réglé" : "Remettre à lire"}</button></div></div>`;
      }).join("") : `<p class="muted">Aucun message pour l'instant.</p>`}</div>
  </div>`;
  view.querySelectorAll(".tp-who").forEach((b) => b.addEventListener("click", () => {
    const open = b.getAttribute("aria-expanded") !== "true";
    b.setAttribute("aria-expanded", open);
    document.getElementById(b.getAttribute("aria-controls")).hidden = !open;
    if (open) opened.add(b.dataset.who); else opened.delete(b.dataset.who);
  }));
  view.querySelectorAll("[data-id]").forEach((b) => b.addEventListener("click", async () => {
    b.disabled = true;
    const { error } = await sb.rpc("teacher_set_report", { report_id: +b.dataset.id, new_status: b.dataset.to });
    if (error) { b.disabled = false; b.textContent = "Réessayer"; return; }
    draw(view, sb, me);
  }));
}

// Everything the app saved for one student: account, level test, streak, each lesson, missed questions, words.
function detail(p) {
  if (!p.progress) return `<p class="muted">Les détails ne sont pas encore disponibles.</p>`;
  const d = p.progress, done = d.lessons || {}, cards = Object.values(d.cards || {}), s = d.streak || {};
  const items = cards.filter((c) => c.kind === "item" && c.ref), words = cards.filter((c) => c.kind === "word" && c.ref);
  const due = cards.filter((c) => c.due <= today()).length;

  // Finished lessons, and lessons with answered questions that were never finished (left halfway).
  const byLesson = {};
  items.forEach((c) => { const b = (byLesson[c.ref.lesson] ||= { n: 0, missed: 0 }); b.n++; if (c.wrong) b.missed++; });
  const lessons = LESSONS.filter((l) => done[l.id] || byLesson[l.id]).map((l) => {
    const r = done[l.id], b = byLesson[l.id] || { n: 0, missed: 0 };
    return `<li><span><b>${esc(lessonName(l))}</b><small>${b.missed} question${b.missed > 1 ? "s" : ""} ratée${b.missed > 1 ? "s" : ""} sur ${b.n}</small></span>
      ${r?.done ? `<span class="chip good">Finie · ${pct(r.best)} · ${"☀".repeat(r.suns || 0)}</span>` : `<span class="chip poppy">Commencée, pas finie</span>`}</li>`;
  }).join("");

  const missed = items.filter((c) => c.wrong).sort((a, b) => b.wrong - a.wrong || a.box - b.box).map((c) => {
    const q = question(c.ref);
    return `<li><span>« ${esc(q.text)} »<small>${esc(lessonName(q.lesson))} · ${tries(c)}</small></span>
      ${c.box === 0 ? `<span class="chip poppy">Dernière réponse fausse</span>` : `<span class="chip good">Rattrapée</span>`}</li>`;
  }).join("");

  const wordChips = words.sort((a, b) => b.wrong - a.wrong).map((c) =>
    `<span class="chip ${c.wrong ? "poppy" : "lake"}" title="${c.seen ? esc(tries(c)) : "pas encore révisé"}">${esc(c.ref.mk)} · ${esc(c.ref.en)}</span>`).join("");

  return `<div class="tp-detail">
    <dl class="tp-facts">
      <dt>Inscrit</dt><dd>${when(p.joined)}</dd>
      <dt>Dernière connexion</dt><dd>${when(p.last_sign_in)}</dd>
      <dt>Dernier progrès enregistré</dt><dd>${when(p.last_activity)}</dd>
      <dt>Test de niveau</dt><dd>${d.level ? `${esc(d.level)}, commence à ${esc(TOWNS[d.startTown || 0]?.mk || "")}` : "pas fait"}</dd>
      <dt>Série</dt><dd>${s.last == null ? "aucun jour d'entraînement" : `${s.count} jour${s.count > 1 ? "s" : ""} · dernier jour d'entraînement : ${dayNum(s.last)}`}</dd>
      <dt>À réviser aujourd'hui</dt><dd>${due} question${due > 1 ? "s" : ""} ou mot${due > 1 ? "s" : ""}</dd>
    </dl>
    <div><h4>Leçons</h4>${lessons ? `<ul class="tp-list">${lessons}</ul>` : `<p class="muted">Aucune leçon commencée.</p>`}</div>
    ${missed ? `<div><h4>Questions ratées</h4><ul class="tp-list">${missed}</ul></div>` : ""}
    ${wordChips ? `<div><h4>Mots appris (${words.length}) · en rouge : déjà ratés en révision</h4><div class="tp-words">${wordChips}</div></div>` : ""}
    ${p.id ? `<div class="row"><a class="btn small ghost" href="${POSTHOG}/person/${encodeURIComponent(p.id)}" target="_blank" rel="noopener">Ses visites et écrans, heure par heure, dans PostHog</a></div>` : ""}
  </div>`;
}

// The questions most students get wrong: the first place to look when a lesson needs fixing.
function hard(students) {
  const all = {};
  students.forEach((p) => Object.entries(p.progress?.cards || {}).forEach(([id, c]) => {
    if (c.kind !== "item" || !c.ref) return;
    const a = (all[id] ||= { ref: c.ref, wrong: 0, seen: 0, who: 0 });
    a.wrong += c.wrong || 0; a.seen += c.seen || 0; if (c.wrong) a.who++;
  }));
  const top = Object.values(all).filter((a) => a.wrong).sort((a, b) => b.who - a.who || b.wrong - a.wrong).slice(0, 10);
  if (!top.length) return "";
  return `<div class="card"><h3>Questions qui bloquent</h3><p class="muted">Les questions les plus ratées, tous élèves confondus.</p>
    <ul class="tp-list">${top.map((a) => { const q = question(a.ref); return `<li><span>« ${esc(q.text)} »<small>${esc(lessonName(q.lesson))} · ratée ${a.wrong} fois sur ${a.seen}</small></span>
      <span class="chip poppy">${a.who} élève${a.who > 1 ? "s" : ""}</span></li>`; }).join("")}</ul></div>`;
}
