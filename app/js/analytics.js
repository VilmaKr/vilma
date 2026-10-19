// Visits, time spent and lessons finished, measured with PostHog (EU servers, Frankfurt).
// Nothing is stored on the device (no cookies): a visit lasts until the page is closed. Signed-in students
// are recognised by their account number, never their e-mail. Everything stays off while KEY is empty.
import * as cloud from "./cloud.js";

// Project key of the PostHog project "Elena": public by design, it can only send events.
const KEY = "phc_ovMbG4vKpAuXhDmNRbfLT7Bp8gcyqgBauAQBSxv3Ajta";
const HOST = "https://eu.i.posthog.com";
const LIB = "https://cdn.jsdelivr.net/npm/posthog-js@1.435.5/+esm";

let ph = null;
const waiting = []; // events from before the library has loaded
let who = null;

function send(name, props) {
  if (!KEY) return;
  if (ph) ph.capture(name, props);
  else if (waiting.length < 50) waiting.push([name, props]);
}
// A screen of the app (the address after # is not seen as a new page by PostHog on its own).
export const page = (screen) => send("$pageview", { $current_url: location.href, screen });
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
    });
    ph = posthog;
  } catch (e) {
    return; // blocked or offline: the app works the same without it
  }
  follow();
  waiting.splice(0).forEach(([n, p]) => ph.capture(n, p));
  cloud.onChange(follow);
}
