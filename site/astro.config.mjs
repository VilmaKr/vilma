import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://macedonianwithvilma.com",
  trailingSlash: "always",
  i18n: {
    defaultLocale: "en",
    // Same order as the language menu.
    locales: ["en", "fr", "it", "mk"],
    routing: {
      prefixDefaultLocale: true,
      // "/" picks the visitor's language itself (src/pages/index.astro).
      redirectToDefaultLocale: false,
    },
  },
});
