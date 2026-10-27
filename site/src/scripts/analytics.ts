// Visits counted with PostHog (EU servers, Frankfurt), in the same project as the Elena app.
// Nothing is stored on the device (no cookies, no banner needed): a visit lasts until the page is closed.
// Only page views and a few clicks are sent (see the privacy page). Vilma's tests on localhost are never counted.

// Project key of the PostHog project "Elena": public by design, it can only send events.
const KEY = "phc_ovMbG4vKpAuXhDmNRbfLT7Bp8gcyqgBauAQBSxv3Ajta";
const HOST = "https://eu.i.posthog.com";
const LIB = "https://cdn.jsdelivr.net/npm/posthog-js@1.435.5/+esm";

type PostHog = { capture: (name: string, props?: Record<string, unknown>) => void };

const off = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
let ph: PostHog | null = null;
const waiting: [string, Record<string, unknown>][] = []; // events from before the library has loaded

export function track(name: string, props: Record<string, unknown> = {}) {
  if (off) return;
  const all = { site: "vitrine", language: document.documentElement.lang, ...props };
  if (ph) ph.capture(name, all);
  else if (waiting.length < 50) waiting.push([name, all]);
}

async function start() {
  if (off) return;
  try {
    const { default: posthog } = await import(/* @vite-ignore */ LIB);
    posthog.init(KEY, {
      api_host: HOST,
      persistence: "memory",
      person_profiles: "identified_only",
      autocapture: false,
      capture_pageview: false,
      capture_pageleave: true,
      disable_session_recording: true,
    });
    ph = posthog;
    ph!.capture("$pageview", { site: "vitrine", language: document.documentElement.lang });
    for (const [name, props] of waiting.splice(0)) ph!.capture(name, props);
  } catch {
    // Blocked or offline: the site works the same without statistics.
  }
}

// Links marked data-track="name" send that event when clicked (booking, app…).
document.addEventListener("click", (e) => {
  const link = (e.target as HTMLElement).closest<HTMLElement>("[data-track]");
  if (link) track(link.dataset.track!, { place: link.dataset.place });
});

start();
