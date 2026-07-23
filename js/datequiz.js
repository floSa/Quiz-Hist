// Moteur générique du jeu "Datation" : on pioche une carte { id, label, year, fin }
// et on doit retrouver SA période. Les leurres sont les périodes d'AUTRES cartes,
// choisies selon la difficulté (les plus éloignées = facile, les plus proches =
// difficile). Réutilisable pour rois, découvertes, personnages…
// Voir createDateGame() en bas de fichier.
import * as store from "./store.js";
import * as srs from "./srs.js";
import * as settings from "./settings.js";

// --------------------------------------------------------------------------- //
// Fonctions pures (testées dans tests/run_datequiz.mjs)

export function periodLabel(card) {
  return card.fin ? `${card.year}–${card.fin}` : `${card.year}`;
}

// Choisit `count` leurres parmi `others` selon la difficulté, par distance de
// début de règne avec la bonne carte. facile → les plus éloignés ; difficile →
// les plus proches ; normal → un tirage aléatoire.
export function pickDistractors(card, others, difficulty, count = 3, rng = Math.random) {
  const byDist = [...others].sort((a, b) => Math.abs(a.year - card.year) - Math.abs(b.year - card.year));
  if (difficulty === "difficile") return byDist.slice(0, count);
  if (difficulty === "facile") return byDist.slice(-count);
  return [...others].sort(() => rng() - 0.5).slice(0, count);
}

export function buildOptions(card, others, difficulty, rng = Math.random) {
  const distractors = pickDistractors(card, others, difficulty, 3, rng);
  const opts = [card, ...distractors].map((c) => ({ id: c.id, label: periodLabel(c) }));
  // tri chronologique : plus lisible qu'un ordre aléatoire, et ne trahit pas la réponse
  opts.sort((a, b) => parseInt(a.label, 10) - parseInt(b.label, 10));
  return opts;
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
// Fabrique un jeu de datation à partir d'un paquet de cartes { id, label, year, fin }.
// `noun` : comment nommer une carte dans l'énoncé (ex. "le roi", "la découverte").
export function createDateGame({ key, title, sub, skill, cards, noun = "" }) {
  function build(state, recent) {
    const card = pickCard(cards, state, skill, recent);
    const others = cards.filter((c) => c.id !== card.id);
    const options = buildOptions(card, others, settings.difficulty());
    return {
      skill,
      item: card.id,
      prompt: `Quelle est la période ${noun ? noun + " " : ""}<b>${card.label}</b> ?`,
      stimulus: card.img ? { kind: "image", value: card.img } : { kind: "text" },
      options,
      correct: card.id,
      correctLabel: periodLabel(card),
      explain: `${card.label} : ${periodLabel(card)}`,
    };
  }

  return { key, title, sub, build };
}
