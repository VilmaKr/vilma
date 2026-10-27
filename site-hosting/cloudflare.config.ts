import { defineConfig } from "cf/config";

// The showcase site, served by Cloudflare like the Elena app (static files from ../site/dist, see wrangler.config.ts).
export default defineConfig({
  accountId: "c040e45710d5ab95f24630c3d34057d4",
  worker: {
    name: "vitrine",
    compatibilityDate: "2026-10-06",
    domains: ["macedonianwithvilma.com", "www.macedonianwithvilma.com"],
    workersDev: false,
    previewUrls: false,
    assets: {
      htmlHandling: "auto-trailing-slash",
      notFoundHandling: "404-page",
    },
  },
});
