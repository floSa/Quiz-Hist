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
| [`js/timeline.js`](../js/timeline.js) | Moteur du jeu Timeline (pur, testé) — voir §3bis | ✅ générique, réutilisable |
| [`js/datequiz.js`](../js/datequiz.js) | Moteur du jeu Datation (pur, testé) — voir §3ter | ✅ générique, réutilisable |
| [`js/reign.js`](../js/reign.js) | Moteur du jeu « qui régnait ? » (pur, testé) | ✅ générique, réutilisable |
| [`js/games.js`](../js/games.js) | Assemble les jeux depuis la liste `cats` (10 thématiques) | catalogue |
| [`js/data.js`](../js/data.js) | Chargement des paquets (`fetch` + cache) | charge `data/*.json` |
| [`js/learn.js`](../js/learn.js) | Page « Apprendre » (une section repliable par thème) | générique |

Ajouter une thématique = un fichier `data/<thème>.json` (cartes
`{ id, label, year, fin?, wp }`), une entrée dans `data.js` (`FILES`) et une
dans le tableau `cats` de `games.js`. Les jeux Timeline + Datation (et, si
`reign: true`, le jeu « qui régnait ») sont créés automatiquement, la carte est
ajoutée à la Timeline mélangée, et la page Apprendre gagne une section. Aucun
autre fichier à toucher.

## 3. Contrat d'un jeu

Un jeu est un objet ajouté au tableau `games.GAMES` :

```js
{
  key:   "identifiant_unique",
  title: "Titre affiché dans la nav",
  sub:   "Sous-titre optionnel",
  build(state, recent) => Question,
}
```

`build` reçoit l'état de progression (`state`, pour piocher en priorité les
connaissances faibles/en retard via `srs.weight`) et les derniers items posés
(`recent`, pour éviter les répétitions immédiates), et retourne une
**Question** :

```js
{
  skill:   "cle_competence",      // préfixe srs, ex. "date", "personnage"
  item:    "identifiant_item",    // la connaissance suivie, ex. "revolution_francaise"
  prompt:  "Énoncé de la question",
  stimulus: { kind: "text" } | { kind: "image", value: "chemin_relatif" },  // ex. un portrait
  options: [{ id, label }, ...], // QCM, 2 à 4 propositions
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

### 3bis. Le jeu Timeline (implémentation de référence)

[`js/timeline.js`](../js/timeline.js) fournit `createTimelineGame({ key,
title, sub, skill, cards })` : à partir d'un paquet de cartes `{ id, label,
year }`, il génère un jeu complet où on pioche une carte et on doit la placer
dans le bon « trou » d'une frise qui se construit au fil de la session
(pondérée par `srs.weight` : les items faibles/en retard reviennent plus
souvent). Les options affichées sont les trous de la frise, filtrés selon la
difficulté (`js/settings.js`) : les plus éloignés du bon trou en facile, les
plus proches (voisins immédiats) en difficile — même logique que les
distracteurs de quiz-trainer.

Pour ajouter une nouvelle catégorie Timeline (découvertes, personnages…) :
adapter les données au format `{ id, label, year }` dans `games.js` et
appeler `createTimelineGame` avec une nouvelle `skill`. Rien à toucher dans
`timeline.js` ni `app.js`.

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
  8531 par défaut).
- `node tests/run.mjs` (ou `npm test`) : tests du moteur `srs.js`.
