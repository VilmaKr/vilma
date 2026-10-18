# Mise en ligne de l'app Elena

Ce dossier publie le contenu de `../app` sur https://app.macedonianwithvilma.com (Cloudflare Workers, fichiers statiques).

Pour publier une nouvelle version :

```bash
cd app-hosting
npm install
cf deploy
```

Il faut être connecté avec `cf auth login`. `app/.assetsignore` liste les fichiers à ne pas publier.
