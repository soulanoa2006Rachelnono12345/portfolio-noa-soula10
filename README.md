# Noa Soula · Portfolio 2026

Portfolio interactif : une ville futuriste en 3D, explorée en drone, avec six quartiers (Alternance, Études, Passions, Anglais, Expériences pro, Compétences).

## Lancer en local

```bash
npm install
npm run dev
```

## Modifier le contenu

Tous les textes, photos et vidéos sont dans **`src/content.js`**. Les médias sont dans `public/media/img` (WebP) et `public/media/video` (MP4).

Pour ajouter le CV plus tard : déposer `public/cv.pdf`, puis ajouter un lien dans `PROFILE` (fichier `src/content.js`).

## Architecture

| Fichier | Rôle |
|---|---|
| `src/world/layout.js` | Géographie : île, lacs, rivière, routes, position des quartiers |
| `src/world/city.js` | Génération de la ville (bâtiments, montagnes, monuments, nuages, véhicules) |
| `src/world/materials.js` | Shaders : fenêtres procédurales, eau, néons, faisceaux |
| `src/world/director.js` | Caméra « drone » : vols, plongées, inclinaison, retour |
| `src/world/engine.js` | Rendu Three.js, post-traitement (bloom), navigation, qualité adaptative |
| `src/ui/panel.js` | Panneaux de contenu, galeries, vidéos, visionneuse |
| `src/ui/minimap.js` | Mini-carte radar |

## Mise en ligne (gratuite)

**GitHub Pages** : pousser ce dossier sur un dépôt GitHub, puis dans *Settings → Pages*, choisir *Source : GitHub Actions*. Le workflow `.github/workflows/deploy.yml` construit et publie le site à chaque mise à jour.

**Netlify Drop** : lancer `npm run build`, puis glisser le dossier `dist` sur https://app.netlify.com/drop.

Sur téléphone : ouvrir l'URL, puis « Ajouter à l'écran d'accueil ». Le site s'ouvre en plein écran comme une application.
