// Moteur générique du jeu "Timeline" : on pioche une carte (roi, découverte,
// personnage…) et on doit la placer dans le bon "trou" d'une frise qui se
// construit au fil de la session. Réutilisable pour n'importe quel jeu de
// cartes { id, label, year } — voir createTimelineGame() en bas de fichier.
import * as store from "./store.js";
import * as srs from "./srs.js";
import * as settings from "./settings.js";

// --------------------------------------------------------------------------- //
// Fonctions pures (testées dans tests/run_timeline.mjs)

export function gapsFor(timeline) {
  const gaps = [];
  for (let i = 0; i <= timeline.length; i++) {
    if (timeline.length === 0) gaps.push({ index: 0, label: "…" });
    else if (i === 0) gaps.push({ index: 0, label: `Avant ${timeline[0].label} (${timeline[0].year})` });
    else if (i === timeline.length) gaps.push({ index: i, label: `Après ${timeline[i - 1].label} (${timeline[i - 1].year})` });
    else gaps.push({ index: i, label: `Entre ${timeline[i - 1].label} (${timeline[i - 1].year}) et ${timeline[i].label} (${timeline[i].year})` });
  }
  return gaps;
}

export function correctGapIndex(timeline, year) {
  for (let i = 0; i < timeline.length; i++) if (year < timeline[i].year) return i;
  return timeline.length;
}

// Parmi tous les trous, n'en affiche que `max` (dont toujours le bon) : les
// plus éloignés du bon trou (facile), un mélange (normal), ou les voisins
// immédiats du bon trou (difficile — les plus piégeux).
export function selectDisplayedGaps(gaps, correctIndex, difficulty, max = 4) {
  if (gaps.length <= max) return gaps;
  const others = gaps.filter((g) => g.index !== correctIndex);
  const byDist = [...others].sort((a, b) => Math.abs(a.index - correctIndex) - Math.abs(b.index - correctIndex));
  let chosen;
  if (difficulty === "difficile") chosen = byDist.slice(0, max - 1);
  else if (difficulty === "facile") chosen = byDist.slice(-(max - 1));
  else chosen = [...others].sort(() => Math.random() - 0.5).slice(0, max - 1);
  return [...chosen, gaps[correctIndex]].sort((a, b) => a.index - b.index);
}

export function insertSorted(timeline, card) {
  const idx = correctGapIndex(timeline, card.year);
  const next = [...timeline];
  next.splice(idx, 0, { id: card.id, label: card.label, year: card.year });
  return next;
}

function weightedPick(items, weights) {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

function pickCard(cards, timeline, state, skill, recent) {
  const placed = new Set(timeline.map((t) => t.id));
  const candidates = cards.filter((c) => !placed.has(c.id));
  if (!candidates.length) return null; // deck épuisé pour cette session
  const recentIds = new Set((recent || []).slice(-3));
  const pref = candidates.filter((c) => !recentIds.has(c.id));
  const from = pref.length ? pref : candidates;
  const weights = from.map((c) => srs.weight(store.getItem(state, skill, c.id)));
  return weightedPick(from, weights);
}

// --------------------------------------------------------------------------- //
// Fabrique d'un jeu Timeline à partir d'un paquet de cartes { id, label, year }.
export function createTimelineGame({ key, title, sub, skill, cards }) {
  let timeline = [];
  let pendingCard = null;

  function reseed() {
    const seed = cards[Math.floor(Math.random() * cards.length)];
    timeline = [{ id: seed.id, label: seed.label, year: seed.year }];
  }

  function build(state, recent) {
    if (!timeline.length) reseed();
    let card = pickCard(cards, timeline, state, skill, recent);
    if (!card) {
      reseed(); // frise complète pour cette session → on repart d'une nouvelle
      card = pickCard(cards, timeline, state, skill, recent);
    }
    pendingCard = card;
    const gaps = gapsFor(timeline);
    const correctIndex = correctGapIndex(timeline, card.year);
    const shown = selectDisplayedGaps(gaps, correctIndex, settings.difficulty());
    return {
      skill,
      item: card.id,
      prompt: `Place « <b>${card.label}</b> » sur la frise.`,
      stimulus: card.img ? { kind: "image", value: card.img } : { kind: "text" },
      options: shown.map((g) => ({ id: String(g.index), label: g.label })),
      correct: String(correctIndex),
      correctLabel: gaps[correctIndex].label,
      explain: `${card.label} : ${card.year}${card.fin ? "–" + card.fin : ""}`,
    };
  }

  function onAnswered() {
    if (!pendingCard) return;
    timeline = insertSorted(timeline, pendingCard);
    pendingCard = null;
  }

  return { key, title, sub, build, onAnswered };
}
