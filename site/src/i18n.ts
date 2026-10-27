// The site's four languages and their texts (src/locales/*.json, one file per language, same keys).
import en from "./locales/en.json";
import fr from "./locales/fr.json";
import it from "./locales/it.json";
import mk from "./locales/mk.json";

export type Texts = typeof en;
const TEXTS: Record<Language, Texts> = { en, fr, it, mk };

// Same order everywhere: the language menu, the links Google reads, the page addresses.
export const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "fr", name: "Français" },
  { code: "it", name: "Italiano" },
  { code: "mk", name: "Македонски" },
] as const;
export type Language = (typeof LANGUAGES)[number]["code"];
export const DEFAULT_LANGUAGE: Language = "en";

export function isLanguage(value: unknown): value is Language {
  return LANGUAGES.some((l) => l.code === value);
}

export function texts(lang: string | undefined): Texts {
  return TEXTS[isLanguage(lang) ? lang : DEFAULT_LANGUAGE];
}

// Links shared by every page.
export const BOOKING_URL = "https://calendar.app.google/LhZg3MrzVNYJ36v66";
export const APP_URL = "https://app.macedonianwithvilma.com";
export const CONTACT_EMAIL = "krstevska.vilma95@gmail.com";
