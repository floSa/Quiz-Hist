# Architecture — Quiz-Histo

Le **COMMENT** : modules, flux d'une manche, moteur de maîtrise. Le
**POURQUOI** est dans [CADRAGE.md](CADRAGE.md).

## 1. Vue d'ensemble

Application **statique** : le navigateur charge des modules ES qui pilotent un
cycle question/réponse et persistent la progression en `localStorage`. Aucun
backend, aucune base de données, aucun compte.

```mermaid
flowchart LR
  subgraph Navigateur
    app[app.js<br/>orchestrateur]
    games[games.js<br/>catalogue de jeux — VIDE]
    dataMod[data.js<br/>chargement — VIDE]
    srs[srs.js<br/>maîtrise]
    store[store.js<br/>persistance]
    learn[learn.js<br/>Apprendre — VIDE]
    ls[(localStorage)]
  end
  app --> games --> srs
  games --> dataMod
  app --> store --> ls
  app --> learn
```

## 2. Modules

| Fichier | Rôle | État |
|---|---|---|
| [`js/srs.js`](../js/srs.js) | Moteur de maîtrise (répétition espacée), pur et testé | ✅ générique |
| [`js/store.js`](../js/store.js) | Persistance `localStorage` de la progression | ✅ générique |
| [`js/settings.js`](../js/settings.js) | Difficulté globale, persistée | ✅ générique |
| [`js/app.js`](../js/app.js) | Navigation, cycle de jeu QCM, tableau de bord | ✅ générique |
| [`js/format.js`](../js/format.js) | Formatage des années (dont « av. J.-C. »), pur | ✅ générique |
| [`js/timeline.js`](../js/timeline.js) | Helpers de frise : trous, insertion triée (purs, testés) | ✅ générique, réutilisable |
| [`js/timeline_game.js`](../js/timeline_game.js) | Jeu Timeline **interactif** (écran, modes, placement) — voir §3bis | ✅ écran dédié |
| [`js/datequiz.js`](../js/datequiz.js) | Moteur du jeu Datation (pur, testé) — voir §3ter | ✅ générique, réutilisable |
| [`js/reign.js`](../js/reign.js) | Moteur du jeu « qui régnait ? » (pur, testé) | ✅ générique, réutilisable |
| [`js/games.js`](../js/games.js) | Assemble les 3 jeux et leurs thématiques (liste `cats`) | catalogue |
| [`js/data.js`](../js/data.js) | Chargement des paquets (`fetch` + cache) | charge `data/*.json` |
| [`js/learn.js`](../js/learn.js) | Page « Apprendre » (une section repliable par thème) | générique |

Ajouter une thématique = un fichier `data/<thème>.json` (cartes
`{ id, label, year, fin?, wp, tl? }` — `tl` = ancrage Timeline, voir §3bis), une
entrée dans `data.js` (`FILES`) et une dans le tableau `cats` de `games.js`. La
thématique apparaît alors comme **chip** dans Dater (et dans « Qui régnait ? » si
`reign: true`), devient jouable dans la Timeline (seule ou mélangée) et gagne une
section dans Apprendre. Aucun autre fichier à toucher — et **aucun jeu de plus
dans la nav**.

## 3. Contrat d'un jeu

**Un jeu = un mécanisme, pas une thématique.** La thématique est un *filtre*
choisi dans le jeu (chips au-dessus du plateau, sélection persistée par
`settings.getSelection` / `setSelection`) — pas une entrée de nav de plus. D'où
trois jeux : Timeline, Dater, Qui régnait ?

Un jeu QCM est un objet ajouté au tableau `games.GAMES` :

```js
{
  key:   "identifiant_unique",
  title: "Titre affiché dans la nav",
  sub:   "Sous-titre optionnel",
  build(state, recent) => Question,
  // optionnel — active les chips de thématiques (voir app.js/buildThemeBar) :
  themes: [{ key, emoji, name, cards, … }],
  themeMode: "multi" | "single",   // multi : au moins une cochée
  selection() => [clés],
  setSelection([clés]),
}
```

`build` reçoit l'état de progression (`state`, pour piocher en priorité les
connaissances faibles/en retard via `srs.weight`) et les derniers items posés
(`recent`, pour éviter les répétitions immédiates), et retourne une
**Question** :

```js
{
  skill:   "cle_competence",      // préfixe srs, ex. "date_rois" (peut varier par carte)
  item:    "identifiant_item",    // la connaissance suivie, ex. "revolution_francaise"
  prompt:  "Énoncé de la question",
  // image → affichée À CÔTÉ des réponses ; year → l'année en gros (c'est elle la question)
  stimulus: { kind: "text" } | { kind: "image", value: "chemin" } | { kind: "year", value: "1625" },
  options: [{ id, label, img? }, ...], // QCM, 2 à 4 propositions ; `img` = miniature
  correct: "id_de_la_bonne_option",
  explain: "précision optionnelle affichée après la réponse",
}
```

`app.js` gère ensuite l'affichage, la notation (`store.record`), l'
enchaînement automatique et le tableau de bord — sans rien connaître du
contenu du jeu. Chaque compétence utilisée doit avoir un libellé dans
`games.SKILLS`, et chaque item un libellé dans `games.ITEMS`, pour apparaître
lisiblement dans le tableau de bord.

Un jeu peut aussi exposer `onAnswered(question, correct)` (optionnel) pour
réagir à l'issue d'une manche — utilisé par le jeu Timeline (§3bis) pour
insérer la carte révélée dans la frise de session.

### 3bis. Le jeu Timeline (interactif, écran dédié)

Contrairement aux jeux QCM, la Timeline n'est **pas** dans `GAMES` et ne passe
pas par le cycle question/réponse de `app.js` : c'est un jeu de plateau qui gère
son propre écran (`#timeline`). [`js/timeline_game.js`](../js/timeline_game.js)
expose `create(container, { onScore })` → `{ open() }` :

- **Écran de départ** : choix d'un **mode** (mort subite / infini) et d'une ou
  plusieurs **thématiques** (lues dans `games.THEMES` ; « Toutes » coche tout).
- **Ancrage Timeline** : le jeu exige un **événement précisément daté**, pas un
  intervalle. Chaque carte « période » (règne, mandat, vie, monument) porte donc
  `tl = { event, y, m? }` (le fait marquant, son année, son mois facultatif) —
  utilisé **uniquement** ici ; les jeux Dater / Qui régnait continuent d'utiliser
  `{ year, fin }`. `tlAnchor` / `tlKey` / `tlDateLabel` lisent cet ancrage (à
  défaut de `tl`, la carte est déjà ponctuelle → `{ label, year }`). Le mois
  départage deux cartes de la même année (Deschanel / Millerand, 1920) et affine
  l'affichage (« mai 2017 »). Les événements curés sont dans
  [`scripts/build_timeline_events.py`](../scripts/build_timeline_events.py)
  (ré-applicable, vérifie l'absence de collision année+mois par thème).
- **Partie** : `pickInitial` tire deux cartes (frise de départ), `pickNext`
  pioche la carte suivante, et un clic sur un « trou » déclenche `judge` (le trou
  est-il bon ? via `compare`). Deux faits de la même année dont on ne connaît pas
  les mois sont acceptés dans les deux ordres. `pickNext` tire d'abord une
  thématique, puis une carte : chacune sort autant. En **mort subite**, la
  première erreur termine la partie ; en **infini**, la carte mal placée est
  remise au bon endroit avec un **voile rouge** et l'on continue jusqu'à
  `MAX_CARDS` (50). `fitBoard` donne aux cartes la plus grande taille qui tient à
  l'écran.
- Chaque placement est noté via `onScore(skill, item, correct)` (fourni par
  `app.js`), avec `skill = frise_<thème>` — les cartes sont étiquetées `_cat`
  dans `games.js` pour retrouver leur thème dans une partie mélangée.

`pickInitial`, `pickNext`, `judge`, `tlAnchor`, `tlKey` et `gapFor` sont **purs**
(testés dans [`tests/run_timeline_game.mjs`](../tests/run_timeline_game.mjs)).

### 3ter. Le jeu Datation

[`js/datequiz.js`](../js/datequiz.js) fournit `createDateGame({ key, title,
sub, skill, cards, noun })` : à partir des mêmes cartes `{ id, label, year,
fin }`, il génère un QCM « quelle est la période de X ? ». Les 4 propositions
sont des périodes de règne (triées chronologiquement) ; les 3 leurres sont
choisis selon la difficulté — les périodes les plus éloignées en facile, les
règnes immédiatement voisins en difficile. Se branche exactement comme le jeu
Timeline (nouveau paquet de cartes → nouvel appel dans `games.js`).

## 4. Moteur de maîtrise (répétition espacée)

Identique à quiz-trainer — voir [`js/srs.js`](../js/srs.js) et ses tests
([`tests/run.mjs`](../tests/run.mjs)) :

- Bonne réponse : `m += GAIN × (1 - m)` (asymptote vers 1, jamais atteinte).
- Mauvaise réponse : `m *= PENALTY` (chute franche).
- L'échéance de réapparition dépend de `m` (de ~45 s à 3 semaines).
- Le tirage d'un item est pondéré par `weight(item)` : plus faible ou en
  retard → plus de chances d'être posé (à charge des jeux de l'utiliser dans
  `build`).

## 5. Système de difficulté

Un sélecteur **global** (barre latérale, `settings.js`) : Facile / Normal /
Difficile, persisté en `localStorage`. Chaque jeu est libre de l'utiliser
(distracteurs plus proches/pièges à mesure qu'on monte, comme dans
quiz-trainer) ou de l'ignorer.

## 6. Outillage de dev

- `python scripts/serve.py` : serveur statique sans cache navigateur (port
  8532 par défaut).
- `node tests/run.mjs` (ou `npm test`) : tests du moteur `srs.js`.
