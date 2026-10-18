import { defineConfig } from "cf/config";

export default defineConfig({
  accountId: "c040e45710d5ab95f24630c3d34057d4",
  worker: {
    name: "elena",
    compatibilityDate: "2026-10-06",
    domains: ["app.macedonianwithvilma.com"],
    workersDev: false,
    previewUrls: false,
  },
});
