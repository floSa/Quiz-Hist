# Quiz-Histo

**Application web statique pour réviser l'histoire par répétition espacée : ce qu'on rate revient vite, ce qu'on maîtrise s'espace — on suit la connaissance réelle accumulée, pas un score de quiz.**

![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-F7DF1E?logo=javascript&logoColor=black)
![Build](https://img.shields.io/badge/build-aucun-555555)

Même architecture que son cousin [quiz-trainer](https://github.com/floSa/quiz-trainer) (géographie) :
moteur de maîtrise, persistance locale, tableau de bord. Jeu phare :
**Timeline** interactif (place les cartes sur la frise, modes mort subite / infini).

## Démarrage

Sous Windows, double-cliquer sur `start.bat` ; sous Ubuntu ou WSL, lancer `./start.sh`. Le jeu s'ouvre dans le navigateur ; Ctrl+C pour arrêter.

**Prérequis** : Python 3 (pour le serveur de dev fourni). Ouvrir le projet en
`file://` ne marche **pas** — les modules JS exigent http.

```bash
python scripts/serve.py        # serveur de dev statique sans cache, port 8532
# → http://localhost:8532
```

## Les jeux

Dix **thématiques** (paquets de cartes), chacune illustrée et jouable de deux
façons ; rois, présidents et empereurs ont en plus un jeu « qui régnait » ; une
frise mélange tout.

| Thématique | Cartes |
|---|---|
| 🏰 **Rois de France** | 41 rois, de Clovis Ier (481) à Louis-Philippe Ier (1830) |
| 🇫🇷 **Présidents de la République** | 25 présidents, de Louis-Napoléon Bonaparte (IIe, 1848) à Macron (Ve) |
| 🏛️ **Empereurs romains** | 16 empereurs, d'Auguste à Théodose Ier |
| 🔬 **Découvertes & inventions** | de l'imprimerie (1455) à l'iPhone (2007) |
| ⚔️ **Grands événements** | de la fondation de Rome (−753) à l'arrivée de l'euro (2002) |
| 🛡️ **Batailles célèbres** | de Marathon (−490) à la guerre des Six Jours (1967) |
| 🕌 **Monuments & merveilles** | de la pyramide de Khéops à Burj Khalifa (construction) |
| 🎨 **Chefs-d'œuvre de la peinture** | de Botticelli (1485) à Guernica (1937) |
| 🎼 **Compositeurs** | de Vivaldi à Stravinsky (dates de vie) |
| ✍️ **Écrivains** | de Cervantès à Simone de Beauvoir (dates de vie) |

| Mode de jeu | Principe |
|---|---|
| 🎴 **Timeline** | jeu interactif transverse. À l'écran de départ on choisit un **mode** et une ou plusieurs **thématiques** (ou toutes). Deux cartes tirées au hasard forment la frise ; on pioche une carte (image + **événement daté**, sans sa date) et on la place dans **n'importe quel trou** — au début, à la fin, ou entre deux cartes. La date n'est révélée qu'après. Chaque carte « période » (règne, mandat, vie, monument) est ancrée sur un **fait marquant précis et propre au sujet de la carte** (une personne → sacre, mort, acte personnel ; un monument → son inauguration ; un artiste → son œuvre — jamais une bataille ou une loi générale, qui aurait sa propre carte). L'intervalle reste réservé aux jeux Dater / Qui régnait. |
| 📅 **Dater** | on montre l'image d'une carte (à côté des réponses), on retrouve sa date/période parmi 4 propositions. Les thématiques se cochent en haut du jeu — une, plusieurs ou toutes. En difficile, les leurres sont les dates les plus proches. |
| 👑 **Qui régnait ?** | une année s'affiche en grand, on retrouve qui gouvernait parmi 4 **portraits**. Une thématique de personnes à la fois (rois / présidents / empereurs), sinon la réponse ne serait pas unique. |

> Un jeu = un **mécanisme**, pas une thématique : celle-ci est un filtre choisi
> dans le jeu (et mémorisé), pas une entrée de menu de plus.

Deux modes de Timeline :

| Mode | Principe |
|---|---|
| ☠️ **Mort subite** | la première erreur arrête la partie (le bon trou est montré). |
| ♾️ **Infini** | une carte mal placée est quand même remise au bon endroit, signalée par un voile rouge, et l'on enchaîne jusqu'à 50 cartes . |

Chaque carte est illustrée (portrait, tableau, photo, gravure…). Pour les rois
médiévaux sans portrait, on utilise une pièce, un sceau ou une enluminure.

## Comment ça marche (le moteur, déjà en place)

- Chaque connaissance = **compétence × item** (ex. `date:revolution_francaise`)
  a une **maîtrise** ∈ [0,1]. Bonne réponse → elle monte ; mauvaise → elle
  chute fort.
- L'**échéance** dépend de la maîtrise : faible → revient dans la session,
  élevée → dans plusieurs jours.
- Le tableau de bord agrège la maîtrise par compétence et liste, par
  connaissance, chaque item déjà rencontré (du plus faible au plus sûr).

> Constantes et intervalles : [`js/srs.js`](js/srs.js).

## Ajouter un jeu

Le contrat générique des jeux QCM (Dater, Qui régnait) est documenté en tête de
[`js/games.js`](js/games.js) : un objet `{ key, title, sub, build(state,
recent) }` qui retourne une question QCM (texte ou image). Le jeu **Timeline**,
lui, est interactif et transverse : il pilote son propre écran
([`js/timeline_game.js`](js/timeline_game.js)) et se sert de `games.THEMES` pour
proposer les paquets de cartes. Voir
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Écran

Sur PC, la frise, les images et les réponses prennent toute la place. Sur
téléphone, le menu s'ouvre avec ☰, la carte à placer reste visible et la frise
défile dessous. Les cartes sont aussi grandes que l'écran le permet.

## Tests

```bash
npm test
```

Harnais sans dépendance pour le moteur de maîtrise `srs.js` (logique pure,
identique à quiz-trainer).

## Structure du projet

```text
quiz-histo/
├── index.html
├── css/style.css
├── js/
│   ├── srs.js        moteur de maîtrise (répétition espacée, pur)
│   ├── store.js       persistance localStorage
│   ├── settings.js     difficulté globale
│   ├── format.js        formatage des années (dont av. J.-C.)
│   ├── timeline.js       helpers de frise (trous, insertion triée — purs)
│   ├── timeline_game.js  jeu Timeline interactif (écran, modes, placement)
│   ├── datequiz.js        moteur générique du jeu Datation (pur)
│   ├── reign.js            jeu « quel roi régnait ? » (pur)
│   ├── data.js             chargement des paquets (fetch data/*.json)
│   ├── games.js             assemblage des jeux à partir des catégories
│   ├── learn.js              page Apprendre (sections par thème)
│   └── app.js                 navigation, cycle de jeu QCM, tableau de bord
├── data/
│   ├── rois_france.json   + presidents, empereurs_romains, decouvertes,
│   │                        evenements, batailles, monuments, peinture,
│   │                        compositeurs, ecrivains  (un paquet par thème)
│   ├── portraits/         un JPEG par roi (Wikimedia Commons)
│   └── images/<thème>/    illustrations des autres thèmes (Commons)
├── scripts/
│   ├── serve.py                serveur de dev statique sans cache
│   ├── build_portraits.py      récupère les portraits des rois
│   ├── build_images.py         images des autres thèmes (champ `wp`)
│   └── build_timeline_events.py ancrage Timeline `tl` (faits marquants datés)
├── tests/               run.mjs (srs) + run_timeline / run_datequiz / run_reign / run_data
└── docs/               CADRAGE.md, ARCHITECTURE.md
```

## Données & crédits

- **Dates** : dates canoniques (Wikipédia) — 41 rois de France, et des
  découvertes, événements et monuments célèbres. Les monuments à longue
  construction et les guerres sont donnés en **périodes** (début–fin).
- **Images** : [Wikimedia Commons](https://commons.wikimedia.org) via l'API
  `pageimages` de Wikipédia FR (`scripts/build_portraits.py` pour les rois,
  `scripts/build_images.py` pour les autres thèmes, à partir du champ `wp` de
  chaque carte). Licences libres variées selon chaque fichier — voir la page
  correspondante sur Commons. Merci aux contributeurs. À défaut de portrait
  (souverains médiévaux), une pièce, un sceau ou une enluminure d'époque est
  utilisé.

## Licences & composants

| Composant | Rôle | Licence |
|---|---|---|
| [Wikimedia Commons](https://commons.wikimedia.org) | Portraits & illustrations | licences libres variées (voir chaque fichier) |
| **Ce projet** | Code applicatif | MIT — Copyright (c) 2026 floSa |

> Le dépôt ne contient pas de fichier `LICENSE` : le code est destiné à être
> distribué sous MIT (aucun `LICENSE` créé ici sans accord explicite).
