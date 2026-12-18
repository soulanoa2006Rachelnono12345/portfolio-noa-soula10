// ─────────────────────────────────────────────────────────────
//  TOUT LE CONTENU DU PORTFOLIO
//  Modifie ce fichier pour mettre à jour les textes, photos et vidéos.
//  Les chemins de médias partent du dossier /public.
// ─────────────────────────────────────────────────────────────

const IMG = (n) => `media/img/${n}.webp`;
const VID = (n) => ({ src: `media/video/${n}.mp4`, poster: `media/video/${n}.jpg` });

// Grande roue de photos de la page d'accueil : uniquement de vraies photos de Noa.
// tag : thème affiché avec la légende · fy : point d'intérêt vertical (0 = haut de la photo, 1 = bas)
export const WHEEL_PHOTOS = [
  { src: IMG('semi-medaille'), tag: 'Sport', caption: 'Semi-marathon de Montpellier 2025', alt: 'Noa embrasse sa médaille du semi-marathon de Montpellier', fy: 0.5 },
  { src: IMG('portrait-costume'), tag: 'Parcours', caption: 'En costume-cravate, sur les marches', alt: 'Noa en costume-cravate sur les marches d\'un bâtiment', fy: 0.62 },
  { src: IMG('thai-elephant'), tag: 'Voyage', caption: 'Rencontre en Thaïlande', alt: 'Noa nourrit un éléphant en Thaïlande', fy: 0.45 },
  { src: IMG('bp-accueil'), tag: 'Expérience', caption: 'Banque Populaire du Sud · à l\'accueil de l\'agence', alt: 'Noa à l\'accueil de l\'agence Banque Populaire, casque sur les oreilles', fy: 0.5 },
  { src: IMG('salon-but'), tag: 'Études', caption: 'Stand BUT GEA sur un salon d\'orientation', alt: 'Noa et un ami en t-shirt rouge GEA sur un stand de salon d\'orientation', fy: 0.45 },
  { src: IMG('brocante'), tag: 'Passion', caption: 'Brocantes et vide-greniers · Paris (75)', alt: 'Noa essaie une veste sur un marché aux puces', fy: 0.35 },
  { src: IMG('semi-course'), tag: 'Sport', caption: 'Semi-marathon de Montpellier · en course', alt: 'Noa en pleine course', fy: 0.35 },
  { src: IMG('thai-coucher'), tag: 'Voyage', caption: 'Thaïlande · coucher de soleil', alt: 'Noa face à la mer au coucher du soleil', fy: 0.45 },
  { src: IMG('bp-equipe'), tag: 'Expérience', caption: 'Banque Populaire du Sud · avec l\'équipe de l\'agence', alt: 'Noa avec l\'équipe de l\'agence Banque Populaire du Sud', fy: 0.45 },
  { src: IMG('neptunia'), tag: 'Expérience', caption: 'Au parc nautique Neptunia', alt: 'Noa et un collègue en polo Neptunia au bord du bassin', fy: 0.45 },
  { src: IMG('thai-singe'), tag: 'Voyage', caption: 'Thaïlande · sur la plage', alt: 'Noa donne de l\'eau à un singe sur une plage', fy: 0.6 },
  { src: IMG('camescope'), tag: 'Création', caption: 'Derrière la caméra', alt: 'Noa avec un caméscope à l\'épaule', fy: 0.35 },
  { src: IMG('iut-costume'), tag: 'Études', caption: 'En costume à l\'IUT de Tarbes', alt: 'Noa et un camarade en costume à l\'IUT', fy: 0.4 },
  { src: IMG('ptut-selfie'), tag: 'Études', caption: 'L\'équipe du PTUT Communication GEA 2025', alt: 'Selfie de l\'équipe du projet tutoré Communication GEA 2025', fy: 0.5 },
  { src: IMG('thai-ponton'), tag: 'Voyage', caption: 'Ponton thaïlandais', alt: 'Ponton bordé de restaurants au bord de l\'eau', fy: 0.5 },
];

export const PROFILE = {
  name: 'Noa Soula',
  title: 'Portfolio 2027',
  tagline: 'Étudiant en BUT GEA · Alternant conseiller commercial chez Ewigo Tarbes',
  phone: '06 98 75 47 06',
  phoneHref: 'tel:+33698754706',
  email: 'soulanoa2006@gmail.com',
  socials: [
    { icon: 'linkedin', label: 'LinkedIn', handle: '@Noasoula', href: 'https://www.linkedin.com/search/results/all/?keywords=Noa%20Soula' },
    { icon: 'tiktok', label: 'TikTok', handle: '@Ironnoa', href: 'https://www.tiktok.com/@ironnoa' },
  ],
};

// Panneau « Qui suis-je ? », accessible depuis le nom en haut de l'écran.
export const ABOUT = {
  id: 'profil',
  name: 'Qui suis-je ?',
  icon: 'user',
  color: '#7fd8ff',
  kicker: 'Profil',
  blocks: [
    { type: 'hero', image: IMG('portrait-costume'), title: 'Noa Soula', subtitle: '3e année de BUT GEA, parcours GEMA · Alternance chez Ewigo Tarbes', chips: ['Sud de la France', 'Ambitieux', 'Sportif', 'Créatif'] },
    {
      type: 'text', title: 'D\'où je viens',
      paragraphs: [
        'J\'ai grandi dans le Sud de la France, dans une petite ville de province. Très tôt, j\'ai été attiré par le sport, qui occupe aujourd\'hui une place importante dans ma vie. Mon éducation et mon parcours m\'ont transmis le goût de l\'effort, la discipline et le sens du devoir.',
      ],
    },
    {
      type: 'text', title: 'Aujourd\'hui',
      paragraphs: [
        'Je suis en troisième année de BUT GEA (Gestion des Entreprises et des Administrations), parcours GEMA (Gestion, Entrepreneuriat et Management des Activités), en alternance chez Ewigo Tarbes.',
        'Cette formation me permet de renforcer mon aisance à l\'oral, d\'améliorer mon anglais et de maîtriser les outils indispensables à la gestion et à la création d\'une entreprise. Mes expériences professionnelles et personnelles m\'ont aussi permis de développer de solides qualités : le relationnel, l\'adaptabilité et la créativité.',
      ],
    },
    {
      type: 'text', title: 'Et demain ?',
      paragraphs: [
        'À l\'issue de mon BUT, je souhaite élargir mes compétences en me spécialisant dans un nouveau secteur. J\'envisage déjà l\'automobile, la publicité ou le monde du sport, qui correspondent à mes centres d\'intérêt et à mes aspirations professionnelles.',
        'Profondément ambitieux, je me fixe des objectifs élevés et je cherche à progresser chaque jour, à travers la musculation, la course à pied et un travail sérieux. Il est aussi important pour moi d\'être bien entouré, pour évoluer dans un environnement sain.',
      ],
    },
    { type: 'quote', text: 'Mon objectif est simple : devenir une meilleure version de moi-même, jour après jour.' },
  ],
};

export const DISTRICTS = [
  // ───────────────────────── 1. ALTERNANCE
  {
    id: 'alternance',
    name: 'Alternance',
    icon: 'briefcase',
    kicker: 'Ewigo Tarbes · 2026/2027',
    summary: 'Conseiller commercial en intermédiation automobile',
    blocks: [
      { type: 'hero', logo: IMG('logo-ewigo'), logoDark: true, title: 'Conseiller commercial', subtitle: 'Ewigo Tarbes · Alternance depuis l\'été 2026', chips: ['Intermédiation automobile', 'Négociation', 'Réseaux sociaux'] },
      {
        type: 'text', title: 'L\'entreprise',
        paragraphs: [
          'À l\'été 2026, j\'ai rejoint Ewigo Tarbes dans le cadre de ma poursuite d\'études en alternance. Ewigo est spécialisée dans l\'intermédiation automobile : nous aidons les particuliers à vendre leur véhicule.',
        ],
      },
      {
        type: 'cards', title: 'Mes missions',
        items: [
          { icon: 'hand', title: 'Conseil commercial', text: 'Accompagner les particuliers dans la vente de leur véhicule.' },
          { icon: 'chat', title: 'Négociation et relation client', text: 'La négociation, la relation et la communication client sont au cœur de mes journées.' },
          { icon: 'video', title: 'Réseaux sociaux', text: 'Je gère les réseaux sociaux de l\'entreprise.' },
          { icon: 'tag', title: 'Contrats d\'intermédiation', text: 'Je découvre le monde de l\'automobile et les différents contrats d\'intermédiation.' },
        ],
      },
      {
        type: 'text', title: 'Pourquoi ce poste me correspond',
        paragraphs: [
          'Cette expérience est en parfaite adéquation avec ma personnalité et mes aspirations professionnelles. L\'automobile fait d\'ailleurs partie des secteurs dans lesquels je m\'imagine évoluer après mon BUT.',
        ],
      },
      {
        type: 'feature', icon: 'instagram', title: 'Nos publications sur Instagram',
        paragraphs: [
          'C\'est sur le compte Instagram d\'Ewigo Tarbes que l\'on peut retrouver les différentes publications que nous avons réalisées avec mon équipe.',
        ],
        link: { href: 'https://www.instagram.com/ewigotarbes/', label: 'Voir @ewigotarbes sur Instagram', icon: 'instagram' },
      },
      { type: 'tags', title: 'Compétences développées', items: ['Négociation', 'Relation client', 'Communication', 'Gestion des réseaux sociaux', 'Utilisation d\'un CRM', 'Secteur automobile'] },
      { type: 'quote', text: 'Merci à l\'équipe d\'Ewigo Tarbes de m\'accueillir pour cette année 2026/2027.' },
    ],
  },

  // ───────────────────────── 2. ÉTUDES
  {
    id: 'etudes',
    name: 'Études',
    icon: 'cap',
    kicker: 'IUT de Tarbes · BUT GEA',
    summary: 'Bac général mention Bien · BUT GEA, parcours GEMA',
    blocks: [
      { type: 'hero', logo: IMG('logo-iut'), title: 'Mon parcours', subtitle: 'Du bac général au Bachelor Universitaire de Technologie' },
      {
        type: 'timeline', title: 'Formation',
        items: [
          { date: 'Lycée', title: 'Baccalauréat général', place: 'Mention Bien', text: 'Spécialités Anglais et SES (Sciences économiques et sociales).' },
          { date: '1re et 2e années', title: 'BUT GEA', place: 'IUT de Tarbes', text: 'Gestion des Entreprises et des Administrations : gestion, marketing, communication, travaux de groupe et stages en entreprise.' },
          { date: '2026/2027', title: 'BUT GEA · 3e année en alternance', place: 'Parcours GEMA · Bac+3', text: 'Gestion, Entrepreneuriat et Management des Activités. Une année en alternance chez Ewigo Tarbes.', current: true },
        ],
      },
      {
        type: 'text', title: 'Projet tutoré Communication GEA',
        kicker: '2e année',
        paragraphs: [
          'Au début de ma deuxième année de BUT GEA, j\'ai dû choisir un projet tutoré qui allait m\'accompagner tout au long de l\'année. Attiré par la communication et le développement de nouvelles compétences, j\'ai choisi le Projet Communication GEA. Ce projet tutoré se distingue par la grande autonomie et la liberté totale laissées aux étudiants.',
          'J\'y ai tenu un rôle important, notamment dans la création de chaque vidéo : mise en scène, écriture des scripts, choix des musiques et montage. Présenter ma formation dans les lycées et sur les salons avait pour but d\'aider les lycéens à faire le meilleur choix d\'orientation. Cette expérience m\'a donné une vraie aisance à l\'oral et une meilleure confiance en moi.',
        ],
      },
      {
        type: 'list', title: 'Les missions du projet',
        items: [
          'Production régulière de vidéos sur la vie étudiante de l\'IUT',
          'Présentation du BUT GEA dans des lycées',
          'Présentation du BUT GEA sur des salons d\'orientation : INFOSUP (Toulouse) et STUDYRAMA (Biarritz)',
          'Animation des Journées Portes Ouvertes de l\'IUT de Tarbes',
        ],
      },
      {
        type: 'gallery', title: 'En images',
        items: [
          { src: IMG('salon-but'), alt: 'Noa et un camarade en t-shirt GEA sur un stand de salon d\'orientation', caption: 'Stand BUT GEA sur un salon d\'orientation' },
          { src: IMG('ptut-selfie'), alt: 'Selfie de l\'équipe du projet tutoré Communication GEA 2025', caption: 'L\'équipe du PTUT Communication GEA 2025' },
          { src: IMG('ptut-lycee'), alt: 'Présentation du BUT GEA devant une classe de lycéens', caption: 'Présentation du BUT GEA dans un lycée' },
          { src: IMG('camescope'), alt: 'Noa avec un caméscope à l\'épaule', caption: 'Derrière la caméra' },
        ],
      },
      { type: 'video', title: 'Montage : la vie à l\'IUT', ...VID('video-etudes-pro'), loop: true, silent: true },
      {
        type: 'cards', title: 'Travaux de groupe marquants',
        intro: 'Pendant ces périodes, les cours sont suspendus pour se consacrer pendant plusieurs jours à l\'analyse de cas d\'entreprise. Chaque travail se conclut le plus souvent par une présentation orale.',
        items: [
          { icon: 'spark', title: 'Business Game : création d\'un restaurant', text: 'Créer un restaurant dans un environnement concurrentiel, avec une partie publicité et marketing, une partie financière et une partie ressources humaines. La dimension entrepreneuriale du projet m\'a permis de mettre ma créativité en avant.' },
          { icon: 'chat', title: 'Posture professionnelle', text: 'Simulation d\'un entretien d\'embauche en langue étrangère pour un poste de barman dans un hôtel de la région. J\'ai joué le rôle du candidat et mis en pratique mon anglais dans un contexte professionnel.' },
          { icon: 'globe', title: 'Stratégie d\'exportation : Schwarzwald Delights', text: 'Élaborer une stratégie d\'exportation vers la France pour une entreprise de produits du terroir biologiques : croissance du secteur, opportunités, perspectives. J\'ai développé mes compétences en analyse de marché, en recherche d\'informations et en travail collaboratif.' },
        ],
      },
      {
        type: 'gallery', title: 'Travaux marketing', note: 'Supports de marketing territorial réalisés pour la ville de Pamiers, lors de mon stage à l\'Office du commerce et des entreprises.',
        items: [
          { src: IMG('mkt-coeurdeville'), alt: 'Affiche « Pamiers cœur de ville »', caption: 'Pamiers, cœur de ville' },
          { src: IMG('mkt-epicerie'), alt: 'Affiche « Ouvre ton épicerie ! » à Pamiers', caption: 'Ouvre ton épicerie !' },
          { src: IMG('mkt-bonvivre'), alt: 'Visuel « Pamiers, une ville où il fait bon vivre »', caption: 'Une ville où il fait bon vivre' },
        ],
      },
    ],
  },

  // ───────────────────────── 3. PASSIONS
  {
    id: 'passions',
    name: 'Passions',
    icon: 'flame',
    kicker: 'Sport · Voyage · Lecture · Création',
    summary: 'Ce qui m\'anime en dehors du travail',
    blocks: [
      {
        type: 'feature', icon: 'run', title: 'Course à pied et musculation',
        paragraphs: [
          'Le sport fait partie de ma vie depuis l\'enfance. Depuis quelques années, je pratique chaque jour la course à pied et la musculation. Ces sports m\'apportent un cadre et de la discipline au quotidien, et me poussent à me dépasser.',
          'Après des moments stressants ou importants, ils jouent un rôle capital dans mon bien-être : ils me permettent de me vider l\'esprit et de profiter pleinement de chaque moment.',
        ],
        badge: { logo: IMG('logo-basicfit'), label: 'Je m\'entraîne chez Basic-Fit' },
        stat: { value: '21,1 km', label: 'Semi-marathon de Montpellier 2025' },
      },
      {
        type: 'gallery', layout: 'mosaic',
        items: [
          { src: IMG('semi-medaille'), alt: 'Noa embrasse sa médaille du semi-marathon de Montpellier', caption: 'Semi-marathon de Montpellier 2025' },
          { src: IMG('semi-course'), alt: 'Noa en pleine course', caption: 'En course' },
        ],
      },
      {
        type: 'feature', icon: 'zap', title: 'HYROX',
        paragraphs: [
          'L\'HYROX est un sport émergent : une course de 8 km ponctuée de différents obstacles entre chaque exercice, une sorte de parcours du combattant ! L\'objectif : terminer la course le plus rapidement possible.',
          'Ci-dessous, une vidéo montage de mon meilleur ami et moi-même, qui avons participé ensemble à l\'HYROX de Bordeaux.',
        ],
        badge: { logo: IMG('logo-hyrox'), alt: 'Logo HYROX', label: 'HYROX de Bordeaux 2026' },
      },
      { type: 'video', ...VID('video-hyrox'), loop: true, caption: 'Hyrox de Bordeaux 2026' },
      {
        type: 'feature', icon: 'plane', title: 'Voyage',
        paragraphs: [
          'Le monde est si vaste qu\'il faudrait plusieurs vies pour le découvrir en entier. Bouger, partir à l\'aventure et découvrir de nouvelles cultures m\'animent profondément.',
          'Mon dernier voyage, et le plus grand, a été un mois en Thaïlande avec un ami. Ce fut une révélation : ce sentiment de liberté et les surprises du quotidien m\'ont fait comprendre que le voyage est essentiel. Je sais aussi que voyager est un luxe, qui n\'est pas donné à tout le monde. Je compte donc me donner les moyens de réussir pour pouvoir repartir plus souvent.',
        ],
      },
      {
        type: 'gallery', layout: 'mosaic',
        items: [
          { src: IMG('thai-elephant'), alt: 'Noa nourrit un éléphant en Thaïlande', caption: 'Rencontre en Thaïlande' },
          { src: IMG('thai-singe'), alt: 'Noa donne de l\'eau à un singe sur une plage', caption: 'Sur la plage' },
          { src: IMG('thai-coucher'), alt: 'Noa face à la mer au coucher du soleil', caption: 'Coucher de soleil' },
          { src: IMG('thai-ponton'), alt: 'Ponton bordé de restaurants au bord de l\'eau', caption: 'Ponton thaïlandais' },
          { src: IMG('thai-jungle'), alt: 'Cascade au milieu de la jungle', caption: 'Dans la jungle' },
        ],
      },
      {
        type: 'feature', icon: 'book', title: 'Lecture',
        paragraphs: [
          'La lecture est pour moi un outil essentiel : une échappatoire, un puits sans fin de connaissances et d\'histoires. J\'aime les romans classiques et les livres de développement personnel.',
          'Elle enrichit mon vocabulaire, m\'apporte un regard nouveau sur le monde et la société, et m\'aide à développer de nouvelles compétences, comme l\'aisance à l\'oral.',
        ],
      },
      {
        type: 'books', title: 'Ma sélection',
        items: [
          { src: IMG('livre-parole-sport-combat'), title: 'La parole est un sport de combat', author: 'Bertrand Périer' },
          { src: IMG('livre-promesse-aube'), title: 'La promesse de l\'aube', author: 'Romain Gary' },
          { src: IMG('livre-dorian-gray'), title: 'Le portrait de Dorian Gray', author: 'Oscar Wilde' },
          { src: IMG('livre-kilometre-zero'), title: 'Kilomètre zéro', author: 'Maud Ankaoua' },
          { src: IMG('livre-moment-present'), title: 'Le pouvoir du moment présent', author: 'Eckhart Tolle' },
          { src: IMG('livre-pensees'), title: 'Pensées', author: 'Blaise Pascal' },
        ],
      },
      {
        type: 'feature', icon: 'tag', title: 'Brocantes et vide-greniers',
        paragraphs: [
          'Depuis quelques années, je suis passionné par l\'univers des brocantes et des vide-greniers. En plus de m\'apporter un complément de revenus, cet environnement m\'offre de très bons moments : discuter et rencontrer de nouvelles personnes chaque dimanche est un vrai plaisir.',
          'Négocier, faire de bonnes affaires et connaître précisément les prix des articles, notamment des vêtements et des chaussures, est comme un jeu pour moi.',
        ],
        image: { src: IMG('brocante'), alt: 'Noa essaie une veste sur un marché aux puces', caption: 'Marché aux puces : Paris (75)' },
      },
      {
        type: 'feature', icon: 'video', title: 'Création de vidéos sur TikTok',
        paragraphs: [
          'J\'ai toujours eu un esprit très créatif et une vraie passion pour l\'humour. Cette année, je me suis lancé dans la création de vidéos humoristiques sur les réseaux sociaux, notamment sur TikTok.',
          'C\'est une façon de me mettre en danger : en publiant, j\'expose mon image au monde entier, et c\'est précisément ce qui me plaît. Chaque vidéo est une nouvelle histoire, un nouveau défi. J\'y découvre le doute, les commentaires malveillants, la peur du ridicule. Plusieurs de mes publications ont pourtant rencontré un certain succès, ce qui m\'encourage à persévérer. Les retours, positifs comme négatifs, m\'aident à affiner mon humour et à gagner en confiance.',
          'Plus tard, je m\'imagine créer ma propre société. Aujourd\'hui, une entreprise absente des réseaux sociaux a peu de chances de rivaliser avec ses concurrents. Apprendre tôt à capter l\'attention et à réaliser des vidéos percutantes est difficile, mais j\'y travaille. Transformer une idée abstraite en quelque chose de concret est profondément stimulant, et j\'y retrouve un vrai esprit entrepreneurial : se réinventer, créer, accepter la critique.',
        ],
        link: { href: 'https://www.tiktok.com/@ironnoa', label: 'Voir @Ironnoa sur TikTok' },
      },
      { type: 'video', title: 'Extraits TikTok', ...VID('video-tiktok'), loop: true },
    ],
  },

  // ───────────────────────── 4. ANGLAIS
  {
    id: 'anglais',
    name: 'Anglais',
    icon: 'globe',
    kicker: 'Niveau B2 · TOEIC 810',
    summary: 'Une langue que je pratique à l\'oral comme à l\'écrit',
    blocks: [
      { type: 'english' },
      {
        type: 'cards', title: 'Comment je l\'ai développé',
        items: [
          { icon: 'cap', title: 'Bac spécialité Anglais', text: 'L\'anglais était l\'une de mes deux spécialités au bac général, obtenu avec mention Bien.' },
          { icon: 'plane', title: 'Un mois en Thaïlande', text: 'Un mois de voyage où l\'anglais était ma langue du quotidien, ce qui m\'a permis de le perfectionner.' },
          { icon: 'chat', title: 'Posture professionnelle', text: 'Simulation d\'un entretien d\'embauche en langue étrangère dans le cadre du BUT GEA.' },
          { icon: 'cap', title: 'BUT GEA', text: 'La formation me permet de continuer à améliorer ma maîtrise de l\'anglais.' },
        ],
      },
      { type: 'video', title: 'My last internship', ...VID('video-anglais-stage-bpsud'), caption: 'Je présente en anglais mon stage à la Banque Populaire du Sud.', featured: true },
    ],
  },

  // ───────────────────────── 5. EXPÉRIENCES PRO
  {
    id: 'experiences',
    name: 'Expériences pro',
    icon: 'building',
    kicker: 'Banque · Collectivité · Accueil du public',
    summary: 'Banque Populaire du Sud · Neptunia · Mairie de Pamiers',
    blocks: [
      {
        type: 'experience',
        logo: IMG('logo-bpsud'),
        title: 'Chargé de relation client',
        org: 'Banque Populaire du Sud',
        date: 'Du 10 avril au 10 juin 2026',
        context: 'Stage de 2e année de BUT GEA',
        paragraphs: [
          'Ce stage a été une expérience vraiment formatrice : j\'ai découvert en profondeur le métier de conseiller bancaire. La relation client était au centre de mes missions.',
          'Il m\'a surtout permis de travailler un point faible que j\'avais identifié : la relation téléphonique avec les clients. Aujourd\'hui, je peux affirmer que j\'ai de réelles compétences en prospection téléphonique et en relation client.',
        ],
        missions: ['Conseiller les clients', 'Prospecter', 'Accueillir les clients de l\'agence', 'Participer aux réunions d\'entreprise'],
        gallery: [
          { src: IMG('bp-accueil'), alt: 'Noa à l\'accueil de l\'agence Banque Populaire, casque sur les oreilles', caption: 'À l\'accueil de l\'agence' },
          { src: IMG('bp-equipe'), alt: 'Noa avec l\'équipe de l\'agence Banque Populaire du Sud', caption: 'Avec l\'équipe de l\'agence' },
        ],
      },
      {
        type: 'experience',
        title: 'Agent d\'accueil et d\'entretien',
        org: 'Piscine Neptunia · Pamiers',
        date: 'Étés 2024, 2025 et 2026',
        context: 'Emploi saisonnier · ma première expérience professionnelle',
        paragraphs: [
          'Accueillir les clients chaque jour m\'a permis de développer mes premières compétences en relation client. J\'occupe aussi un rôle de médiateur pour maintenir un cadre agréable dans l\'établissement.',
          'L\'entretien des bassins et des vestiaires fait partie intégrante du poste. L\'ensemble demande un bon esprit d\'équipe pour garantir une bonne expérience à tous les usagers.',
        ],
        missions: ['Accueil des usagers', 'Médiation', 'Entretien des bassins et des vestiaires', 'Travail en équipe'],
        gallery: [
          { src: IMG('neptunia'), alt: 'Noa et un collègue en polo Neptunia au bord du bassin', caption: 'Au parc nautique Neptunia' },
        ],
      },
      {
        type: 'experience',
        title: 'Chargé de mission commerce',
        org: 'Office du commerce et des entreprises · Mairie de Pamiers',
        date: 'Février 2024 · 1 mois',
        context: 'Stage de 1re année de BUT GEA',
        paragraphs: [
          'Ce stage m\'a offert un poste polyvalent. En tant que chargé de mission commerce à l\'Office du commerce et des entreprises, mes missions étaient variées : secrétariat, marketing territorial, démarchage des entreprises locales pour recueillir des informations professionnelles et participation à l\'organisation du marché du dimanche.',
          'Au-delà de la richesse de cette expérience, ce stage m\'a aidé à mieux me connaître : j\'ai compris que je m\'épanouis davantage dans un environnement fait de challenges, de défis quotidiens, de prise de risques et de perspectives d\'évolution claires.',
        ],
        missions: ['Secrétariat', 'Marketing territorial', 'Démarchage des entreprises locales', 'Organisation du marché du dimanche'],
        gallery: [
          { src: IMG('mkt-coeurdeville'), alt: 'Affiche « Pamiers cœur de ville »', caption: 'Pamiers, cœur de ville' },
          { src: IMG('mkt-epicerie'), alt: 'Affiche « Ouvre ton épicerie ! » à Pamiers', caption: 'Ouvre ton épicerie !' },
          { src: IMG('mkt-bonvivre'), alt: 'Visuel « Pamiers, une ville où il fait bon vivre »', caption: 'Une ville où il fait bon vivre' },
        ],
      },
    ],
  },

  // ───────────────────────── 6. COMPÉTENCES
  {
    id: 'competences',
    name: 'Compétences',
    icon: 'zap',
    kicker: 'Ce que je sais faire',
    summary: 'Commercial · Communication · Numérique · Gestion',
    blocks: [
      {
        type: 'text',
        paragraphs: ['Chaque compétence est reliée à l\'expérience où je l\'ai développée.'],
      },
      {
        type: 'skills',
        groups: [
          {
            title: 'Commercial et relation client', icon: 'hand',
            items: [
              { name: 'Relation client', proof: 'Banque Populaire du Sud · Neptunia · Ewigo' },
              { name: 'Prospection téléphonique', proof: 'Banque Populaire du Sud' },
              { name: 'Négociation', proof: 'Ewigo · brocantes et vide-greniers' },
              { name: 'Conseil client', proof: 'Banque Populaire du Sud · Ewigo' },
              { name: 'Accueil du public', proof: 'Banque Populaire du Sud · Neptunia' },
            ],
          },
          {
            title: 'Communication', icon: 'chat',
            items: [
              { name: 'Aisance à l\'oral', proof: 'Salons INFOSUP et STUDYRAMA · lycées · soutenances' },
              { name: 'Anglais B2 · TOEIC 810', proof: 'Bac spécialité Anglais · un mois en Thaïlande' },
              { name: 'Médiation', proof: 'Neptunia' },
            ],
          },
          {
            title: 'Numérique et création', icon: 'video',
            items: [
              { name: 'Montage vidéo (CapCut)', proof: 'Projet tutoré Communication GEA · TikTok' },
              { name: 'Écriture de scripts et mise en scène', proof: 'Projet tutoré Communication GEA' },
              { name: 'Gestion des réseaux sociaux', proof: 'Ewigo · TikTok @Ironnoa' },
              { name: 'Création de sites web', proof: 'Projets personnels' },
              { name: 'Lecture et utilisation d\'un CRM', proof: 'Environnement professionnel' },
            ],
          },
          {
            title: 'Gestion et analyse', icon: 'chart',
            items: [
              { name: 'Analyse de marché', proof: 'Stratégie d\'export Schwarzwald Delights' },
              { name: 'Recherche d\'informations', proof: 'Travaux de groupe BUT GEA' },
              { name: 'Marketing', proof: 'Business Game · marketing territorial' },
              { name: 'Gestion et création d\'entreprise', proof: 'BUT GEA, parcours GEMA' },
            ],
          },
        ],
      },
      {
        type: 'tags', title: 'Qualités',
        items: ['Relationnel', 'Adaptabilité', 'Créativité', 'Discipline', 'Goût de l\'effort', 'Esprit d\'équipe', 'Goût du challenge', 'Ambition'],
      },
    ],
  },
];
