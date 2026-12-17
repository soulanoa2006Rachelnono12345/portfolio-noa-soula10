# Portfolio Noa Soula — Étape 1 : Analyse

## 1. Ce que contient le portfolio Canva (8 sections lues en entier)

| Section Canva | Contenu récupéré | Quartier cible |
|---|---|---|
| Accueil | « Portfolio 2026 », Noa Soula, logos Université / IUT Tarbes | Écran d'arrivée |
| Qui suis-je ? | Origines (Sud, petite ville), sport, BUT GEA 3e année parcours GEMA en alternance chez Ewigo, objectifs (automobile, publicité, sport), devise « devenir une meilleure version de moi-même » + bouton CV | Intro + COMPÉTENCES (qualités) |
| Expérience pro | 3 postes : Banque Populaire du Sud (stage 2e année, 9 semaines, chargé de relation client) · Office du commerce, mairie de Pamiers (stage 1re année) · Piscine Neptunia Pamiers (agent d'accueil et d'entretien, 3 étés) | EXPÉRIENCES PRO |
| Alternance Ewigo | Conseiller commercial + réseaux sociaux, intermédiation automobile, depuis l'été 2026, année 2026/2027 | ALTERNANCE |
| Études | Projet tutoré Communication GEA (vidéos, lycées, INFOSUP, STUDYRAMA, JPO) · Travaux marketing (Office du commerce & BP Sud) · Travaux de groupe : Business Game restaurant, Posture professionnelle (entretien en anglais et espagnol), Stratégie d'export Schwarzwald Delights | ÉTUDES |
| Passions (1) | Brocantes et vide-greniers · Voyage (Thaïlande) · Lecture · Course à pied et musculation (semi-marathon de Montpellier 2025) | PASSIONS |
| Passions (2) | Création de vidéos humoristiques TikTok, projet de créer sa société | PASSIONS |
| Langues | Vidéo « My last internship » (en anglais, stage BP Sud) | ANGLAIS |
| Contact | 06 98 75 47 06 · LinkedIn @Noasoula · TikTok @Ironnoa | Bouton CONTACT |

Le texte brut de chaque section est dans `_sources/canva/page1.txt` à `page8.txt`.

## 2. Ressources fournies

**Photos (17)**
- Logos : Banque Populaire du Sud, Basic-Fit, IUT Tarbes, Ewigo Tarbes
- Expériences : Neptunia (avec collègue), costume devant la mairie, équipe BP Sud, accueil BP Sud au poste
- Études : salon BUT (t-shirt GEA), deux en costume à l'IUT, caméscope (projet com)
- Passions : semi-marathon, brocante, singe et éléphant (Thaïlande)
- Portrait détouré (pose réfléchie) : idéal pour l'accueil ou le contact
- Image de référence : ville futuriste bleue et violette

**Vidéos (4, verticales 1080×1920)**
- `video-anglais-stage-bpsud.mov` (1 min 33) : présentation en anglais du stage BP Sud → ANGLAIS
- `video-tiktok.mov` (10 s) : montage TikTok → PASSIONS
- `video-passions-sport.mov` (13 s) : salle de sport, plage, lecture → PASSIONS
- `video-etudes-pro.mov` (9 s) : IUT, amphi, poignée de main → ÉTUDES ou EXPÉRIENCES

Toutes sont lourdes (84 Mo au total) : elles seront recompressées en MP4/WebM (environ 10 fois plus légères) avec une image d'aperçu.

## 3. Éléments manquants

1. **COMPÉTENCES** : le Canva n'a pas de section dédiée. Je peux la construire uniquement à partir de ce que tu écris déjà (relation client, prospection téléphonique, négociation, oral, montage vidéo, réseaux sociaux, analyse de marché, travail d'équipe, adaptabilité, créativité). Il me manque les logiciels que tu maîtrises (Excel, Canva, CapCut, Pack Office, CRM, etc.).
2. **ANGLAIS** : le Canva n'a qu'une vidéo. Il manque ton niveau (CECRL B1/B2/C1, TOEIC, etc.) et d'éventuelles expériences (voyage en Thaïlande en anglais ?). L'espagnol est cité dans un travail de groupe.
3. **ÉTUDES** : il manque le parcours avant le BUT (bac, spécialités, lycée, années) et les dates des trois années de BUT.
4. **Dates** : périodes exactes des stages (BP Sud, Office du commerce) et années à Neptunia.
5. **Basic-Fit** : le logo est fourni mais n'apparaît pas dans le Canva. Est-ce un club où tu t'entraînes, ou un emploi ?
6. **CV** : le Canva a un bouton CV. Il me faut le fichier PDF.
7. **Liens** : URL complètes de LinkedIn et de TikTok.
8. **Travaux marketing** et **sélection de livres** : visibles dans le Canva sous forme d'images, pas fournis à part.

## 4. Architecture technique proposée

- **Rendu** : vraie ville en 3D temps réel avec **Three.js** (WebGL), générée par le code : gratte-ciel, néons, routes lumineuses, ponts, lacs, brume, montagnes. L'image de référence sert de guide artistique (palette, ambiance), pas d'arrière-plan figé. La caméra glisse, zoome et vole vers chaque quartier.
- **Interface** : HTML/CSS par-dessus la 3D (panneaux en verre dépoli, cartes, galeries, lecteurs vidéo), animés avec GSAP.
- **Outillage** : Vite (build optimisé) avec du JavaScript simple, sans framework lourd, pour un site rapide et facile à maintenir.
- **Contenu** : un seul fichier `content.js` regroupe tous tes textes. Tu pourras les modifier sans toucher au code 3D.
- **Performance** : qualité adaptée à l'appareil (moins d'effets sur téléphone), images en WebP, vidéos chargées à la demande.
- **Accessibilité** : navigation au clavier, menu texte des 6 quartiers toujours accessible, version sans 3D si WebGL est absent, respect de « réduire les animations ».
- **Hébergement gratuit** : GitHub Pages, Netlify ou Vercel, avec une URL publique et une installation en raccourci sur l'écran d'accueil du téléphone (PWA). Coût : 0 €.

## 5. Plan de la ville (proposition)

- **Centre, tour la plus haute** : ALTERNANCE (Ewigo), le présent
- **Nord, campus près des montagnes** : ÉTUDES
- **Est, quartier d'affaires** : EXPÉRIENCES PRO
- **Ouest, port et ponts vers le large** : ANGLAIS (l'ouverture au monde)
- **Sud, parc, lac et stade** : PASSIONS
- **Hub technologique (le dôme)** : COMPÉTENCES

Chaque quartier a sa couleur néon, une balise lumineuse animée, une icône et une étiquette toujours visible. Une barre de navigation donne aussi accès directement aux 6 quartiers.
