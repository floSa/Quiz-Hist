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

**Dix thématiques** illustrées : rois de France, présidents de la République
(IIe → Ve), empereurs romains, découvertes & inventions, grands événements,
batailles célèbres, monuments, peinture, compositeurs, écrivains. Un jeu
**Timeline interactif** transverse (on place les cartes sur une frise, modes mort
subite / infini, thématiques au choix) ; chaque thématique est aussi jouable en
**Datation** (retrouver sa date). Rois, présidents et empereurs ont en plus un
jeu **« qui régnait ? »** (année → personne).

La logique métier est **pure et testée** : helpers de frise
([`js/timeline.js`](../js/timeline.js)) et tirages du jeu Timeline
([`js/timeline_game.js`](../js/timeline_game.js)), Datation
([`js/datequiz.js`](../js/datequiz.js)) et « qui régnait ? »
([`js/reign.js`](../js/reign.js)). Ajouter une thématique ne demande qu'un
fichier de données et une entrée de configuration (voir
[ARCHITECTURE.md](ARCHITECTURE.md) §2).

**Pistes** : nouvelles thématiques (explorateurs, sciences, cinéma…), Timeline
chronométrée, score de partie persistant, glisser-déposer des cartes.

## 3. Objectifs & périmètre

**Dans le périmètre** :
- App **statique**, jouable depuis un simple serveur de fichiers, sans compte.
- Une **progression persistante** locale, pilotée par un moteur de maîtrise.
- Un **système de difficulté** unique s'appliquant à tous les jeux.
- Un **catalogue de jeux** extensible par simple ajout de données.

**Hors périmètre** :
- Pas de **backend**, de **comptes** ni de **synchronisation multi-appareils**.
- Pas de **classement/score compétitif** entre joueurs (on mesure la maîtrise,
  pas un score de partie).
- Pas de **build/bundler** ni de framework front.

## 4. Prochaine étape

Choisir les premiers jeux (types de questions, sources de données) puis
remplir `js/games.js` / `js/data.js` / `js/learn.js` sur le modèle documenté
dans [ARCHITECTURE.md](ARCHITECTURE.md).
