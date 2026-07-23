# Cadrage — Quiz-Histo

Le **POURQUOI** : objectifs, périmètre, hypothèses et décisions produit. Le
**COMMENT** (modules, flux, moteur, difficulté) est dans
[ARCHITECTURE.md](ARCHITECTURE.md).

## 1. Pitch

Application web pour **réviser l'histoire** par **répétition espacée** : on ne
note pas un quiz, on suit la **connaissance réelle** accumulée. Même principe
que [quiz-trainer](https://github.com/floSa/quiz-trainer) (géographie), le
cousin dont ce projet reprend l'architecture.

## 2. État actuel

**Ce qui existe** : le moteur générique (maîtrise, persistance, difficulté),
le squelette de navigation (jeu / Apprendre / tableau de bord), l'outillage de
dev (serveur statique, tests) et un premier jeu : **Timeline — Rois de
France** (41 rois, de Clovis Ier à Louis-Philippe Ier), sur un moteur Timeline
générique ([`js/timeline.js`](../js/timeline.js)) réutilisable pour d'autres
paquets de cartes.

**Prochaines catégories envisagées** (mêmes mécaniques Timeline, nouveaux
paquets de cartes) : découvertes scientifiques, personnalités historiques,
grands événements — avec, une fois plusieurs catégories disponibles, un mode
« toutes les cartes mélangées ».

## 3. Objectifs & périmètre

**Dans le périmètre** :
- App **statique**, jouable depuis un simple serveur de fichiers, sans compte.
- Une **progression persistante** locale, pilotée par un moteur de maîtrise.
- Un **système de difficulté** unique s'appliquant à tous les jeux.
- Un **catalogue de jeux** à définir (voir §2).

**Hors périmètre** :
- Pas de **backend**, de **comptes** ni de **synchronisation multi-appareils**.
- Pas de **classement/score compétitif** entre joueurs (on mesure la maîtrise,
  pas un score de partie).
- Pas de **build/bundler** ni de framework front.

## 4. Prochaine étape

Choisir les premiers jeux (types de questions, sources de données) puis
remplir `js/games.js` / `js/data.js` / `js/learn.js` sur le modèle documenté
dans [ARCHITECTURE.md](ARCHITECTURE.md).
