// Helpers PURS de « frise » (timeline), sans état ni DOM : découpage en trous,
// trou correct pour une année donnée, sélection des trous à afficher, insertion
// triée. Utilisés par le jeu Timeline interactif (js/timeline_game.js) et
// testés dans tests/run_timeline.mjs.
import { formatYear } from "./format.js";

export function gapsFor(timeline) {
  const y = (i) => formatYear(timeline[i].year);
  const at = (i) => `${timeline[i].label} (${y(i)})`;
  const gaps = [];
  for (let i = 0; i <= timeline.length; i++) {
    if (timeline.length === 0) gaps.push({ index: 0, label: "…" });
    else if (i === 0) gaps.push({ index: 0, label: `Avant ${at(0)}` });
    else if (i === timeline.length) gaps.push({ index: i, label: `Après ${at(i - 1)}` });
    else gaps.push({ index: i, label: `Entre ${at(i - 1)} et ${at(i)}` });
  }
  return gaps;
}

export function correctGapIndex(timeline, year) {
  for (let i = 0; i < timeline.length; i++) if (year < timeline[i].year) return i;
  return timeline.length;
}

// Parmi tous les trous, n'en garde que `max` (dont toujours le bon) : les plus
// éloignés du bon trou (facile), un mélange (normal), ou les voisins immédiats
// (difficile). Conservé comme utilitaire de frise (distracteurs de type QCM).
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
