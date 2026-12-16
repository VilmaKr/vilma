// The showcase site's Worker. Every page is a static file (../site/dist), served by Cloudflare
// without this code. This script only answers /api/* (see assets.runWorkerFirst in cloudflare.config.ts):
//
// POST /api/newsletter — the "A Macedonian word, every Tuesday" form. Sends the person to Brevo with
// a confirmation email (double opt-in): they join the list only after clicking the link in it.
// The Elena app (app.macedonianwithvilma.com) offers the same form after the first lesson.
//
// Once a week it also asks Brevo for the account details, because Brevo turns off a key that is
// not used for 90 days (quiet weeks without sign-ups would otherwise break the form).

import brevo from "../../newsletter/brevo.json";

interface Env {
  BREVO_API_KEY: string;
}

const LANGS = ["en", "fr", "it", "mk"];
const HOSTS = [
  "macedonianwithvilma.com",
  "www.macedonianwithvilma.com",
  "app.macedonianwithvilma.com",
  "localhost",
  "127.0.0.1",
];
const SITE = "https://macedonianwithvilma.com";
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

const hostOf = (origin: string) => {
  try {
    return new URL(origin).hostname;
  } catch {
    return "";
  }
};

// The Elena app is on another address: the browser first asks (OPTIONS) whether it may send the form,
// and only lets the app read the answer when these headers name the app's address.
const corsHeaders = (origin: string): Record<string, string> =>
  HOSTS.includes(hostOf(origin))
    ? {
        "access-control-allow-origin": origin,
        "access-control-allow-methods": "POST",
        "access-control-allow-headers": "content-type",
        "access-control-max-age": "86400",
        vary: "origin",
      }
    : {};

const json = (status: number, body: unknown, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra },
  });

function brevoApi(env: Env, path: string, init: RequestInit = {}) {
  return fetch(`https://api.brevo.com/v3${path}`, {
    ...init,
    headers: {
      "api-key": env.BREVO_API_KEY,
      "content-type": "application/json",
      accept: "application/json",
    },
  });
}

async function newsletter(request: Request, env: Env): Promise<Response> {
  const origin = request.headers.get("origin") ?? "";
  const cors = corsHeaders(origin);
  const reply = (status: number, body: unknown) => json(status, body, cors);
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (request.method !== "POST") return reply(405, { error: "method" });

  // Only the site's own pages and the Elena app may use the form (and local tests: the local server
  // rewrites the origin to http://macedonianwithvilma.com, so only the host name is compared).
  if (!HOSTS.includes(hostOf(origin))) {
    console.warn("Sign-up refused, unknown origin:", origin);
    return reply(403, { error: "origin" });
  }

  let data: Record<string, unknown>;
  try {
    data = await request.json();
  } catch {
    return reply(400, { error: "body" });
  }
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

  // The hidden "website" field: people never see it, robots fill it in. Pretend it worked.
  if (text(data.website, 200)) return reply(200, { ok: true });

  const email = text(data.email, 254).toLowerCase();
  if (!EMAIL.test(email)) return reply(400, { error: "email" });
  const firstName = text(data.firstName, 60).replace(/[<>{}]/g, "");
  const lang = LANGS.includes(text(data.lang, 2)) ? text(data.lang, 2) : "en";
  const place = text(data.place, 30).replace(/[^a-z0-9-]/gi, "") || "home";

  const res = await brevoApi(env, "/contacts/doubleOptinConfirmation", {
    method: "POST",
    body: JSON.stringify({
      email,
      attributes: { ...(firstName ? { FIRSTNAME: firstName } : {}), LANGUAGE: lang, SIGNUP_PLACE: place },
      includeListIds: [brevo.listId],
      templateId: brevo.templates.confirm,
      redirectionUrl: `${SITE}/${lang}/newsletter/thanks/`,
    }),
  });
  if (res.ok) return reply(200, { ok: true });

  console.error("Brevo refused the sign-up", res.status, await res.text());
  return reply(502, { error: "brevo" });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/newsletter") return newsletter(request, env);
    return json(404, { error: "not found" });
  },

  // Weekly (see triggers in cloudflare.config.ts): keeps the Brevo key in use.
  async scheduled(_event: ScheduledEvent, env: Env): Promise<void> {
    const res = await brevoApi(env, "/account");
    if (!res.ok) console.error("Brevo key check failed", res.status);
  },
};
