// Vilma's private teacher page (#/vilma). Nothing in the app links here. The data comes from Supabase
// functions that answer only to the accounts in public.teachers; anyone else is sent back to the journey,
// as if the page didn't exist. Written in French: only Vilma reads it.
import { esc } from "./exercises.js";
import * as cloud from "./cloud.js";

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
  const students = people.filter((p) => p.email !== me.email);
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
      ${people.length ? `<div class="tipwrap"><table class="tp-table"><thead><tr><th>Élève</th><th>Inscrit</th><th>Dernière visite</th><th class="n">Leçons</th><th class="n">Soleils</th><th class="n">Mots</th></tr></thead><tbody>
        ${people.map((p) => `<tr><td><b>${esc(p.email || "?")}</b>${p.email === me.email ? " (toi)" : ""}<small>${p.provider === "google" ? "Google" : "E-mail"}${p.level ? ` · niveau ${esc(p.level)}` : ""}</small></td>
          <td>${day(p.joined)}</td><td>${ago(seen(p))}</td><td class="n">${p.lessons}</td><td class="n">${p.suns}</td><td class="n">${p.words}</td></tr>`).join("")}
      </tbody></table></div>` : `<p class="muted">Personne ne s'est encore inscrit.</p>`}</div>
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
  view.querySelectorAll("[data-id]").forEach((b) => b.addEventListener("click", async () => {
    b.disabled = true;
    const { error } = await sb.rpc("teacher_set_report", { report_id: +b.dataset.id, new_status: b.dataset.to });
    if (error) { b.disabled = false; b.textContent = "Réessayer"; return; }
    draw(view, sb, me);
  }));
}
