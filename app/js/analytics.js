// Visits, time spent and lessons finished, measured with PostHog (EU servers, Frankfurt).
// Nothing is stored on the device (no cookies): a visit lasts until the page is closed. Signed-in students
// are recognised by their account number, never their e-mail. Everything stays off while KEY is empty.
import * as cloud from "./cloud.js";

// Project key of the PostHog project "Elena": public by design, it can only send events.
const KEY = "phc_ovMbG4vKpAuXhDmNRbfLT7Bp8gcyqgBauAQBSxv3Ajta";
const HOST = "https://eu.i.posthog.com";
const LIB = "https://cdn.jsdelivr.net/npm/posthog-js@1.435.5/+esm";

// A sign-in link brings secret keys and the e-mail in the address (#access_token=…&refresh_token=…).
// They must never reach the statistics: every text sent to PostHog that holds one is cut before the "#".
const SECRET = /(access|refresh|provider|provider_refresh)_token=|token_hash=|error_description=/;
function clean(v) {
  if (typeof v === "string") return !SECRET.test(v) ? v : v.includes("#") ? v.slice(0, v.indexOf("#")) + "#/sign-in" : "sign-in";
  if (Array.isArray(v)) return v.map(clean);
  if (v && Object.getPrototypeOf(v) === Object.prototype) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)]));
  return v;
}

let ph = null;
const waiting = []; // events from before the library has loaded
let who = null;

function send(name, props) {
  if (!KEY) return;
  if (ph) ph.capture(name, props);
  else if (waiting.length < 50) waiting.push([name, props]);
}
// A screen of the app (the address after # is not seen as a new page by PostHog on its own).
export const page = (screen) => send("$pageview", clean({ $current_url: location.href, screen }));
export const track = (name, props = {}) => send(name, props);

function follow() {
  const id = cloud.current().user?.id || null;
  if (!ph || id === who) return;
  if (id) ph.identify(id);
  else if (who) ph.reset();
  who = id;
}

export async function init() {
  if (!KEY) return;
  try {
    const { default: posthog } = await import(LIB);
    posthog.init(KEY, {
      api_host: HOST,
      persistence: "memory",
      person_profiles: "identified_only",
      capture_pageview: false,
      capture_pageleave: true,
      autocapture: false,
      disable_session_recording: true,
      disable_surveys: true,
      respect_dnt: true,
      before_send: clean, // also covers what the library adds itself ($current_url, $pageleave, first address)
    });
    ph = posthog;
  } catch (e) {
    return; // blocked or offline: the app works the same without it
  }
  follow();
  waiting.splice(0).forEach(([n, p]) => ph.capture(n, p));
  cloud.onChange(follow);
}
