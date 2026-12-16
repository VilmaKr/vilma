import { defineConfig } from "cf/config";

// The showcase site, served by Cloudflare like the Elena app (static files from ../site/dist, see wrangler.config.ts).
// src/worker.ts only answers /api/* (the newsletter form); every other address is a static file.
export default defineConfig({
  accountId: "c040e45710d5ab95f24630c3d34057d4",
  worker: {
    name: "vitrine",
    compatibilityDate: "2026-10-06",
    entrypoint: "./src/worker.ts",
    domains: ["macedonianwithvilma.com", "www.macedonianwithvilma.com"],
    workersDev: false,
    previewUrls: false,
    assets: {
      htmlHandling: "auto-trailing-slash",
      notFoundHandling: "404-page",
      runWorkerFirst: ["/api/*"],
    },
    env: {
      // Brevo key "Website newsletter form" (restricted). Set with `cf workers secrets update`,
      // copy in site-hosting/.env (never committed).
      BREVO_API_KEY: { type: "secret" },
    },
    // Every Monday at 06:00 UTC: keeps the Brevo key in use (see src/worker.ts).
    triggers: [{ type: "scheduled", schedule: "0 6 * * 1" }],
  },
});
