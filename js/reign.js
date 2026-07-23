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
// `question(yearLabel)` construit l'énoncé (défaut : formulation royale).
export function createReignGame({ key, title, sub, skill, cards, question }) {
  const ask = question || ((y) => `Quel souverain régnait en <b>${y}</b> ?`);

  function build(state, recent) {
    const card = pickCard(cards, state, skill, recent);
    let year = unambiguousYear(card);
    // garde-fou : si l'année choisie est couverte par un autre règne, on retombe
    // sur l'année de début (toujours attribuable à cette carte en tête de liste).
    if (reigningAt(cards, year).length > 1) year = card.year;

    const others = cards.filter((c) => c.id !== card.id);
    const distractors = pickDistractors(card, others, settings.difficulty(), 3);
    const options = [card, ...distractors]
      .sort((a, b) => a.year - b.year)
      .map((c) => ({ id: c.id, label: c.label }));

    return {
      skill,
      item: card.id,
      prompt: ask(formatYear(year)),
      stimulus: { kind: "text" },
      options,
      correct: card.id,
      correctLabel: card.label,
      explain: `${card.label} : ${periodLabel(card)}`,
    };
  }

  return { key, title, sub, build };
}
