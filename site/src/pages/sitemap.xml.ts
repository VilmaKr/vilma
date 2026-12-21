// The list of the site's pages for Google and other search engines: https://macedonianwithvilma.com/sitemap.xml
// Every page is listed in each language, with its other languages next to it. robots.txt points here.
import type { APIRoute } from "astro";
import { LANGUAGES } from "../i18n";

// The pages, as the part of the address after the language. Add new pages here.
// Not the newsletter "thanks" page: Google should not list it.
const PAGES = ["", "alphabet/", "privacy/"];

export const GET: APIRoute = ({ site }) => {
  const url = (path: string) => new URL(path, site).href;
  const entries = PAGES.flatMap((page) => {
    const links = [
      ...LANGUAGES.map((l) => `    <xhtml:link rel="alternate" hreflang="${l.code}" href="${url(`/${l.code}/${page}`)}"/>`),
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${url(page ? `/en/${page}` : "/")}"/>`,
    ].join("\n");
    return LANGUAGES.map((l) => `  <url>\n    <loc>${url(`/${l.code}/${page}`)}</loc>\n${links}\n  </url>`);
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join("\n")}
</urlset>
`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
