# Site vitrine — macedonianwithvilma.com

Le site qui présente les cours de Vilma, en 4 langues (anglais, français, italien, macédonien). Fait avec [Astro](https://astro.build), publié chez Cloudflare (voir `../site-hosting`).

## Où sont les choses

- `src/locales/en.json`, `fr.json`, `it.json`, `mk.json` : tous les textes du site, une langue par fichier, avec les mêmes clés.
- `src/pages/[lang]/index.astro` : la page d'accueil (chat de Vilma, cours, app Elena, réservation).
- `src/pages/[lang]/privacy.astro` : la page Confidentialité.
- `src/pages/index.astro` : l'adresse `/`, qui envoie chaque visiteur vers sa langue (celle choisie avec le drapeau, sinon celle du téléphone, sinon l'anglais).
- `src/components/` : morceaux de page (en-tête, bouton des langues, chat, pied de page).
- `src/assets/` : la photo de Vilma et les captures de l'app Elena (une par langue de l'app).
- `src/scripts/analytics.ts` : statistiques de visite PostHog, sans cookies (même projet que l'app).
- `src/pages/sitemap.xml.ts` : le plan du site pour Google (`/sitemap.xml`). Une nouvelle page s'ajoute dans sa liste `PAGES`.
- `public/robots.txt` : laisse entrer tous les robots et leur donne l'adresse du plan du site.

## Référencement (SEO)

Le titre et la description de chaque page (`meta` dans les fichiers de langue) commencent par les mots que les gens tapent dans Google (« cours de macédonien en ligne », « learn Macedonian online », « lezioni di macedone online », « часови по македонски јазик ») et font moins de 155 signes, sinon Google les coupe. La page d'accueil donne aussi à Google une fiche (données schema.org) : Vilma, ses cours en ligne et l'app Elena.

## Voir le site sur l'ordinateur

```bash
npm install
npm run dev
```

## Publier

```bash
npm run build
cd ../site-hosting
npm install
npx cf deploy
```

Il faut être connecté à Cloudflare (`cf auth login`).
