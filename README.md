# Quiz-Histo

**Application web statique pour réviser l'histoire par répétition espacée : ce qu'on rate revient vite, ce qu'on maîtrise s'espace — on suit la connaissance réelle accumulée, pas un score de quiz.**

![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-F7DF1E?logo=javascript&logoColor=black)
![Build](https://img.shields.io/badge/build-aucun-555555)

Même architecture que son cousin [quiz-trainer](https://github.com/floSa/quiz-trainer) (géographie) :
moteur de maîtrise, persistance locale, tableau de bord. Premier jeu en
place : **Timeline — Rois de France**.

## Démarrage

**Prérequis** : Python 3 (pour le serveur de dev fourni). Ouvrir le projet en
`file://` ne marche **pas** — les modules JS exigent http.

```bash
python scripts/serve.py        # serveur de dev statique sans cache, port 8531
# → http://localhost:8531
```

## Les jeux

| Jeu | Principe |
|---|---|
| 🏰 **Timeline — Rois de France** | on pioche un roi (avec son portrait), on doit le placer entre deux rois déjà posés sur la frise (sans connaître sa date à l'avance). 41 rois, de Clovis Ier (481) à Louis-Philippe Ier (1830). |
| 📅 **Dater les rois** | on montre le portrait d'un roi, on retrouve sa période de règne parmi 4 propositions. En difficile, les leurres sont les règnes immédiatement voisins. |

Chaque roi est illustré par un portrait (ou, pour les souverains médiévaux dont
aucun portrait n'existe, une pièce, un sceau ou une enluminure d'époque).

D'autres paquets de cartes sont prévus pour le même moteur Timeline
(découvertes scientifiques, personnalités historiques, grands événements),
avec un mode « toutes les cartes mélangées » une fois plusieurs catégories
disponibles.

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

Le contrat générique est documenté en tête de [`js/games.js`](js/games.js) :
un objet `{ key, title, sub, build(state, recent) }` qui retourne une
question QCM (texte ou image). Le jeu Timeline en est une implémentation
prête à réutiliser pour d'autres paquets de cartes : voir
[`js/timeline.js`](js/timeline.js) et
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Tests

```bash
node tests/run.mjs    # ou : npm test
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
│   ├── timeline.js      moteur générique du jeu Timeline (pur)
│   ├── datequiz.js       moteur générique du jeu Datation (pur)
│   ├── data.js            chargement des données de jeu (fetch data/*.json)
│   ├── games.js             catalogue des jeux (Rois de France pour l'instant)
│   ├── learn.js               page Apprendre (tableau des rois)
│   └── app.js                   navigation, cycle de jeu QCM, tableau de bord
├── data/
│   ├── rois_france.json  cartes des jeux (rois + périodes + portraits)
│   └── portraits/         un JPEG par roi (Wikimedia Commons)
├── scripts/
│   ├── serve.py           serveur de dev statique sans cache
│   └── build_portraits.py récupère les portraits (Wikipédia FR / Commons)
├── tests/               run.mjs (srs), run_timeline.mjs, run_datequiz.mjs
└── docs/               CADRAGE.md, ARCHITECTURE.md
```

## Données & crédits

- **Dates de règne** : liste des monarques de France (Wikipédia), 41 rois de
  Clovis Ier à Louis-Philippe Ier (empereurs exclus).
- **Portraits** : [Wikimedia Commons](https://commons.wikimedia.org) via l'API
  `pageimages` de Wikipédia FR (`python scripts/build_portraits.py`). Licences
  libres variées selon chaque fichier — voir la page correspondante sur
  Commons. Merci aux contributeurs. À défaut de portrait (souverains
  médiévaux), une pièce, un sceau ou une enluminure d'époque est utilisé.

## Licences & composants

| Composant | Rôle | Licence |
|---|---|---|
| [Wikimedia Commons](https://commons.wikimedia.org) | Portraits des rois | licences libres variées (voir chaque fichier) |
| **Ce projet** | Code applicatif | MIT — Copyright (c) 2026 floSa |

> Le dépôt ne contient pas de fichier `LICENSE` : le code est destiné à être
> distribué sous MIT (aucun `LICENSE` créé ici sans accord explicite).
