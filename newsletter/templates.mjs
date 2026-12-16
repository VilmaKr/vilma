// The newsletter emails (confirmation + welcome sequence), as Brevo templates.
// Text source: newsletter/emails-en.md. Run `node newsletter/templates.mjs push` to create or update
// them in Brevo (key in site-hosting/.env); the template ids are saved in newsletter/brevo.json.
// `node newsletter/templates.mjs preview` writes the HTML files to newsletter/preview/ to look at them.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const SITE = "https://macedonianwithvilma.com";
const APP = "https://app.macedonianwithvilma.com";
const BOOKING = "https://calendar.app.google/LhZg3MrzVNYJ36v66";
const SENDER = { name: "Vilma · Macedonian with Vilma", email: "vilma@macedonianwithvilma.com" };
const REPLY_TO = "krstevska.vilma95@gmail.com"; // replies land in Vilma's usual inbox
const ADDRESS = "Macedonian with Vilma · Ivan Andonov 7A, 1407 Sofia, Bulgaria";
const NAME = '{{ contact.FIRSTNAME | default : "there" }}';

const utm = (url, campaign) => `${url}${url.includes("?") ? "&" : "?"}utm_source=newsletter&utm_medium=email&utm_campaign=${campaign}`;

// Small building blocks, written for email programs (tables, inline styles).
const p = (html) => `<p style="margin:0 0 16px;font-size:17px;line-height:1.6;color:#3d3530;">${html}</p>`;
const mk = (word) => `<span lang="mk" style="font-weight:700;color:#1f1a17;">${word}</span>`;
const say = (s) => `<span style="color:#5e544d;">(${s})</span>`;
const button = (label, href) => `
  <table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;"><tr>
    <td style="border-radius:12px;background:#c40000;">
      <a href="${href}" style="display:inline-block;padding:14px 26px;font-size:17px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:12px;">${label}</a>
    </td></tr></table>`;
const wordCard = (word, pron, meaning) => `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;"><tr>
    <td style="padding:20px 24px;border-radius:16px;background:#fff6d6;">
      <div lang="mk" style="font-family:Georgia,'Times New Roman',serif;font-size:40px;font-weight:700;line-height:1.1;color:#c40000;">${word}</div>
      <div style="margin-top:6px;font-size:15px;letter-spacing:0.05em;color:#5e544d;">${pron}</div>
      <div style="margin-top:6px;font-size:18px;font-weight:600;color:#1f1a17;">${meaning}</div>
    </td></tr></table>`;
const list = (items) =>
  `<ul style="margin:0 0 16px;padding-left:22px;font-size:17px;line-height:1.6;color:#3d3530;">${items
    .map((i) => `<li style="margin-bottom:8px;">${i}</li>`)
    .join("")}</ul>`;
const sign = (bye) => `${p(bye)}<p style="margin:0;font-size:17px;line-height:1.6;color:#1f1a17;font-weight:600;">Vilma</p>`;

function layout({ preheader, body, marketing = true }) {
  const footer = marketing
    ? `You're getting this because you signed up for a Macedonian word a week on macedonianwithvilma.com.<br>
       <a href="{{ unsubscribe }}" style="color:#5e544d;">Unsubscribe</a> in one click.<br>${ADDRESS}`
    : `You're getting this because someone (hopefully you!) signed up on macedonianwithvilma.com.<br>${ADDRESS}`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><title>Macedonian with Vilma</title></head>
<body style="margin:0;padding:0;background:#fffdf8;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fffdf8;"><tr><td align="center" style="padding:24px 12px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <tr><td style="padding:0 8px 16px;">
      <a href="${utm(SITE + "/", "header")}" style="text-decoration:none;">
        <img src="${SITE}/logo.png" width="44" height="44" alt="" style="vertical-align:middle;border:0;">
        <span style="vertical-align:middle;margin-left:8px;font-family:Georgia,'Times New Roman',serif;font-size:19px;font-weight:700;color:#1f1a17;">Macedonian with Vilma</span>
      </a>
    </td></tr>
    <tr><td style="padding:32px 28px;background:#ffffff;border:1px solid #efe7da;border-radius:20px;">
      ${body}
    </td></tr>
    <tr><td style="padding:20px 12px;font-size:13px;line-height:1.6;color:#5e544d;text-align:center;">${footer}</td></tr>
  </table>
</td></tr></table>
</body></html>`;
}

export const TEMPLATES = [
  {
    key: "confirm",
    name: "Newsletter · 0 · Confirm sign-up (double opt-in)",
    tag: "optin",
    subject: "Please confirm: your weekly Macedonian word",
    html: layout({
      marketing: false,
      preheader: "One click and you're in.",
      body:
        p(`${mk("Здраво!")} ${say("ZDRA-vo")} That's "hello" in Macedonian.`) +
        p("One click and you're in:") +
        button("Yes, send me my Macedonian word", "{{ doubleoptin }}") +
        p("If you didn't sign up, just ignore this email and you won't hear from me.") +
        sign("Talk soon,"),
    }),
  },
  {
    key: "welcome1",
    name: "Newsletter · 1 · Welcome (day 0)",
    subject: "Добредојде! (and your first word)",
    html: layout({
      preheader: "Welcome! Here's what to expect every Tuesday.",
      body:
        p(`Здраво ${NAME},`) +
        p("I'm Vilma, a Macedonian teacher from North Macedonia, and I'm so happy you're here.") +
        p("Your first word is the one I just used:") +
        wordCard("Здраво", "ZDRA-vo", "hello, hi") +
        p(`It works with everyone: friends, family, the lady at the bakery. It comes from ${mk("здрав")}, "healthy", so every time you say hello, you're also wishing someone good health.`) +
        p(`And the word in the subject line: ${mk("Добредојде")} ${say("do-BRE-doy-de")}: <em>welcome</em>.`) +
        p("<strong>What happens next</strong>") +
        list([
          "Every Tuesday: one word or expression, how to say it, and a real sentence you can use.",
          "A 2-minute read. No homework (unless you want some!).",
          "Questions? Just reply. I read every email myself.",
        ]) +
        p("Want to practise today? Elena, my free app, has short lessons you can do on your phone.") +
        button("Try the Elena app", utm(APP + "/", "welcome-1")) +
        sign(`${mk("До скоро!")} ${say("do SKO-ro")}: <em>see you soon!</em>`),
    }),
  },
  {
    key: "welcome2",
    name: "Newsletter · 2 · Five family phrases (day 3)",
    subject: "5 phrases that will make your Macedonian family smile",
    html: layout({
      preheader: "Short, easy, and they work every time.",
      body:
        p(`Здраво ${NAME},`) +
        p("Many of my students learn Macedonian for one reason: family. A partner's parents, a grandmother in Bitola, cousins at a wedding in Ohrid.") +
        p("Here are five phrases that always make people smile:") +
        list([
          `${mk("Како си?")} ${say("KA-ko si")}: <em>How are you?</em> To a friend. To someone older: ${mk("Како сте?")} ${say("KA-ko ste")}`,
          `${mk("Многу ми е мило.")} ${say("MNO-gu mi e MI-lo")}: <em>Very nice to meet you.</em>`,
          `${mk("Благодарам!")} ${say("bla-GO-da-ram")}: <em>Thank you!</em>`,
          `${mk("Повели!")} ${say("PO-ve-li")}: <em>Here you go! / Come in! / Help yourself!</em> You'll hear it every time someone offers you a coffee. To someone older: ${mk("Повелете!")} ${say("po-VE-le-te")}`,
          `${mk("Наздравје!")} ${say("NA-zdrav-ye")}: <em>Cheers!</em> And also <em>bless you!</em> after a sneeze.`,
        ]) +
        p(`A little secret: Macedonians rarely expect foreigners to speak Macedonian. So even one "${mk("Благодарам")}" with a smile goes a long way.`) +
        p("<strong>Now a question for you:</strong> why are you learning Macedonian? Family, travel, your roots, love? Just hit reply and tell me in one sentence. I read every answer, and it helps me choose the next words.") +
        sign(`${mk("Пријатен ден!")} ${say("PRI-ya-ten den")}: <em>Have a nice day!</em>`),
    }),
  },
  {
    key: "welcome3",
    name: "Newsletter · 3 · Free first lesson (day 7)",
    subject: "Would you like to talk with me? (your first lesson is free)",
    html: layout({
      preheader: "Real conversation from the very first lesson.",
      body:
        p(`Здраво ${NAME},`) +
        p(`In one week you've learned ${mk("Здраво")}, ${mk("Добредојде")} and five phrases for the family. ${mk("Браво!")} ${say("BRA-vo")}`) +
        p("If you'd like to go further, I'd love to meet you in a lesson.") +
        p("<strong>How my lessons work</strong>") +
        list([
          "Online, one-to-one, at a time that suits you.",
          "We speak from the very first lesson, at your level, about your life: your family, your trips, what you love.",
          "Between lessons, you practise at home with the Elena app.",
          "I've given more than 400 lessons online, and my students rate me 5/5.",
        ]) +
        p("Your first lesson is free: we get to know each other, see your level, and plan what you want to learn.") +
        button("Book your free first lesson", BOOKING) +
        p("Not ready yet? No problem at all. Your Macedonian word keeps coming every Tuesday.") +
        sign(mk("До скоро!")) +
        `<p style="margin:20px 0 0;font-size:15px;line-height:1.6;color:#5e544d;">P.S. A question about the lessons? Just reply to this email.</p>`,
    }),
  },
];

// ---- command line (only when this file is run directly, not imported) ----
const direct = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
const mode = direct ? process.argv[2] : "imported";
if (mode === "preview") {
  const dir = path.join(here, "preview");
  fs.mkdirSync(dir, { recursive: true });
  for (const t of TEMPLATES) {
    const html = t.html.replaceAll(NAME, "Anna").replaceAll("{{ doubleoptin }}", "#").replaceAll("{{ unsubscribe }}", "#");
    fs.writeFileSync(path.join(dir, `${t.key}.html`), html);
  }
  console.log("preview written to", dir);
} else if (mode === "push") {
  const env = fs.readFileSync(path.join(here, "../site-hosting/.env"), "utf8");
  const key = env.match(/^BREVO_API_KEY=(.+)$/m)[1].trim();
  const idsFile = path.join(here, "brevo.json");
  const ids = fs.existsSync(idsFile) ? JSON.parse(fs.readFileSync(idsFile, "utf8")) : {};
  ids.templates ??= {};
  for (const t of TEMPLATES) {
    const body = {
      templateName: t.name,
      subject: t.subject,
      htmlContent: t.html,
      sender: SENDER,
      replyTo: REPLY_TO,
      isActive: true,
      ...(t.tag ? { tag: t.tag } : {}),
    };
    const id = ids.templates[t.key];
    const res = await fetch(`https://api.brevo.com/v3/smtp/templates${id ? `/${id}` : ""}`, {
      method: id ? "PUT" : "POST",
      headers: { "api-key": key, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`${t.key}: ${res.status} ${text}`);
    if (!id) ids.templates[t.key] = JSON.parse(text).id;
    console.log(`${t.key}: ${id ? "updated" : "created"} (template ${ids.templates[t.key]})`);
  }
  fs.writeFileSync(idsFile, JSON.stringify(ids, null, 2) + "\n");
} else if (direct) {
  console.log("usage: node newsletter/templates.mjs preview|push");
}
