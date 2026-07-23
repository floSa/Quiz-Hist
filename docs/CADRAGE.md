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

**Dix thématiques** illustrées, chacune jouable en **Timeline** (placer une
carte sur la frise) et en **Datation** (retrouver sa date) : rois de France,
présidents de la Ve République, empereurs romains, découvertes & inventions,
grands événements, batailles célèbres, monuments, peinture, compositeurs,
écrivains. Rois, présidents et empereurs ont en plus un jeu **« qui régnait ? »**
(année → personne). Une **Timeline mélangée** réunit toutes les cartes.

Trois moteurs de jeu **génériques et purs** (testés) : Timeline
([`js/timeline.js`](../js/timeline.js)), Datation
([`js/datequiz.js`](../js/datequiz.js)) et « qui régnait ? »
([`js/reign.js`](../js/reign.js)). Ajouter une thématique ne demande qu'un
fichier de données et une entrée de configuration (voir
[ARCHITECTURE.md](ARCHITECTURE.md) §2).

**Pistes** : nouvelles thématiques (explorateurs, sciences, cinéma…), mode
« frise complète » chronométré, filtres par thème dans la Timeline mélangée.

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
