// The showcase site's Worker. Every page is a static file (../site/dist), served by Cloudflare
// without this code. This script only answers /api/* (see assets.runWorkerFirst in cloudflare.config.ts):
//
// POST /api/newsletter — the "A Macedonian word, every Tuesday" form. Sends the person to Brevo with
// a confirmation email (double opt-in): they join the list only after clicking the link in it.
//
// Once a week it also asks Brevo for the account details, because Brevo turns off a key that is
// not used for 90 days (quiet weeks without sign-ups would otherwise break the form).

import brevo from "../../newsletter/brevo.json";

interface Env {
  BREVO_API_KEY: string;
}

const LANGS = ["en", "fr", "it", "mk"];
const HOSTS = ["macedonianwithvilma.com", "www.macedonianwithvilma.com", "localhost", "127.0.0.1"];
const SITE = "https://macedonianwithvilma.com";
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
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
  if (request.method !== "POST") return json(405, { error: "method" });

  // Only the site's own pages may use the form (and local tests: the local server rewrites the
  // origin to http://macedonianwithvilma.com, so only the host name is compared).
  const origin = request.headers.get("origin") ?? "";
  let host = "";
  try {
    host = new URL(origin).hostname;
  } catch {}
  if (!HOSTS.includes(host)) {
    console.warn("Sign-up refused, unknown origin:", origin);
    return json(403, { error: "origin" });
  }

  let data: Record<string, unknown>;
  try {
    data = await request.json();
  } catch {
    return json(400, { error: "body" });
  }
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

  // The hidden "website" field: people never see it, robots fill it in. Pretend it worked.
  if (text(data.website, 200)) return json(200, { ok: true });

  const email = text(data.email, 254).toLowerCase();
  if (!EMAIL.test(email)) return json(400, { error: "email" });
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
  if (res.ok) return json(200, { ok: true });

  console.error("Brevo refused the sign-up", res.status, await res.text());
  return json(502, { error: "brevo" });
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
