# Noa Soula · Portfolio 2027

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
| `src/audio/sound.js` | Musique (3 pistes, une seule à la fois, enchaînement automatique) et bruitages de vol synthétisés |
| `src/ui/audioPanel.js` | Bouton de réglages (bas droite), panneau audio, message d'accueil sonore |

## Son

- Pistes dans `public/media/audio/` (liste dans `TRACKS`, en haut de `src/audio/sound.js`). Pour en ajouter une, déposer le MP3 et ajouter une ligne.
- La musique démarre au clic sur « Entrer dans la ville ». Les navigateurs bloquent le son avant toute interaction.
- Le volume de la musique et celui des effets sont réglés séparément et mémorisés sur l'appareil.
- La musique baisse pendant la lecture d'une vidéo qui a du son (TikTok, anglais), puis revient.
- Musiques libres de droits : « Chill House » (Aurec), « OMW to Kick the Big Bad » (Fupicat), « Deep House Sunset ».

## Vidéos

Les versions web sont dans `public/media/video/`. Celles qui précèdent les corrections de 2027 sont conservées dans `_sauvegarde/videos-avant-2027/`.
- *La vie à l'IUT* : coupée à 7,05 s, avant l'écran CapCut. La fin se fond dans le début, ce qui donne une boucle continue.
- *Sport, lecture, voyage* : le fondu au noir final est retiré, et la boucle se referme par un fondu enchaîné.
- *Extraits TikTok* : recadrage de 90 px en haut pour retirer le filigrane CapCut, sans flou ni masque, avec le format 9:16 conservé. L'écran gris final est retiré et la boucle se referme par un fondu, son compris.

## Mise en ligne (gratuite)

**GitHub Pages** : pousser ce dossier sur un dépôt GitHub, puis dans *Settings → Pages*, choisir *Source : GitHub Actions*. Le workflow `.github/workflows/deploy.yml` construit et publie le site à chaque mise à jour.

**Netlify Drop** : lancer `npm run build`, puis glisser le dossier `dist` sur https://app.netlify.com/drop.

Sur téléphone : ouvrir l'URL, puis « Ajouter à l'écran d'accueil ». Le site s'ouvre en plein écran comme une application.
