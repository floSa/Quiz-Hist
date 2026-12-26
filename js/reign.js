// Jeu "Quel roi régnait ?" : on donne une année, on retrouve le souverain qui
// régnait alors. Générique pour tout paquet de cartes { id, label, year, fin }
// dont les intervalles ne se chevauchent pas (règnes successifs).
// Voir createReignGame() en bas de fichier.
import * as store from "./store.js";
import * as srs from "./srs.js";
import * as settings from "./settings.js";
import { pickDistractors } from "./datequiz.js";
import { formatYear, periodLabel } from "./format.js";

// --------------------------------------------------------------------------- //
// Fonctions pures (testées dans tests/run_reign.mjs)

// Cartes dont l'intervalle [year, fin] contient `y` (bornes incluses).
export function reigningAt(cards, y) {
  return cards.filter((c) => c.year <= y && y <= (c.fin || c.year));
}

// Une année « sans ambiguïté » à l'intérieur du règne : strictement entre les
// bornes si possible (pour ne pas tomber sur une année de transition partagée
// avec le règne voisin), sinon l'année de début.
export function unambiguousYear(card, rng = Math.random) {
  const lo = card.year + 1;
  const hi = (card.fin || card.year) - 1;
  if (hi < lo) return card.year;
  return lo + Math.floor(rng() * (hi - lo + 1));
}

// --------------------------------------------------------------------------- //
function weightedPick(items, weights, rng = Math.random) {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

function pickCard(cards, state, skill, recent, rng = Math.random) {
  const recentIds = new Set((recent || []).slice(-4));
  const pref = cards.filter((c) => !recentIds.has(c.id));
  const from = pref.length ? pref : cards;
  const weights = from.map((c) => srs.weight(store.getItem(state, skill, c.id)));
  return weightedPick(from, weights, rng);
}

// --------------------------------------------------------------------------- //
// LE jeu « qui régnait ? », commun aux thématiques de personnes (rois,
// présidents, empereurs) : le joueur choisit UNE thématique (chips au-dessus du
// jeu, voir app.js) — une seule à la fois, sinon deux dirigeants de deux pays
// pourraient régner la même année et la question n'aurait plus de réponse unique.
//
// L'année est le vrai stimulus : elle s'affiche en grand (stimulus `year`) et
// l'énoncé se limite à une question courte propre à la thématique — le titre du
// jeu ne la répète plus. Les propositions portent la miniature de chaque
// personne.
//
// `themes` : [{ key, emoji, name, cards, question }] — `question` est la
// formulation courte (ex. « Qui présidait la France ? »).
export function createReignGame({ key, title, themes, selection }) {
  let current = themes.find((t) => t.key === (selection && selection[0])) || themes[0];

  function build(state, recent) {
    const cards = current.cards;
    const skill = `regne_${current.key}`;
    const card = pickCard(cards, state, skill, recent);
    let year = unambiguousYear(card);
    // garde-fou : si l'année choisie est couverte par un autre règne, on retombe
    // sur l'année de début (toujours attribuable à cette carte en tête de liste).
    if (reigningAt(cards, year).length > 1) year = card.year;

    // année de transition (François II n'a régné qu'en 1559-1560) : l'autre
    // souverain de cette année-là serait aussi une bonne réponse, on l'écarte
    const others = cards.filter((c) => c.id !== card.id && !reigningAt([c], year).length);
    const distractors = pickDistractors(card, others, settings.difficulty(), 3);
    const options = [card, ...distractors]
      .sort((a, b) => a.year - b.year)
      .map((c) => ({ id: c.id, label: c.label, img: c.img }));

    return {
      skill,
      item: card.id,
      prompt: current.question || "Qui régnait ?",
      stimulus: { kind: "year", value: formatYear(year) },
      options,
      correct: card.id,
      correctLabel: card.label,
      explain: `${card.label} : ${periodLabel(card)}`,
    };
  }

  return {
    key, title, build,
    themes, themeMode: "single",
    selection: () => [current.key],
    setSelection: (keys) => { current = themes.find((t) => t.key === keys[0]) || current; },
  };
}
