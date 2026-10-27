# Mise en ligne du site vitrine

Ce dossier publie les pages construites dans `../site/dist` sur https://macedonianwithvilma.com et https://www.macedonianwithvilma.com (Cloudflare Workers, fichiers statiques, Worker « vitrine »).

Pour publier une nouvelle version :

```bash
cd ../site
npm run build
cd ../site-hosting
npm install
npx cf deploy
```

Il faut être connecté avec `cf auth login`. Le site ne passe plus par GitHub Pages.
