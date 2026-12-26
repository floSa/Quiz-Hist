// Moteur générique du jeu "Datation" : on pioche une carte { id, label, year, fin? }
// et on doit retrouver SA période (ou son année). Les leurres sont les périodes
// d'AUTRES cartes, choisies selon la difficulté (les plus éloignées = facile, les
// plus proches = difficile). Réutilisable pour rois, découvertes, événements…
// Voir createDateGame() en bas de fichier.
import * as store from "./store.js";
import * as srs from "./srs.js";
import * as settings from "./settings.js";
import { periodLabel, elide } from "./format.js";

// --------------------------------------------------------------------------- //
// Fonctions pures (testées dans tests/run_datequiz.mjs)

// Choisit `count` leurres parmi `others` selon la difficulté, par distance dans
// le temps avec la bonne carte. facile → parmi la moitié la plus éloignée ;
// difficile → les plus proches ; normal → un tirage aléatoire.
export function pickDistractors(card, others, difficulty, count = 3, rng = Math.random) {
  const byDist = [...others].sort((a, b) => Math.abs(a.year - card.year) - Math.abs(b.year - card.year));
  if (difficulty === "difficile") return byDist.slice(0, count);
  if (difficulty === "facile") others = byDist.slice(-Math.max(count, Math.ceil(byDist.length / 2)));
  return [...others].sort(() => rng() - 0.5).slice(0, count);
}

export function buildOptions(card, others, difficulty, rng = Math.random) {
  // jamais deux fois la même date parmi les réponses (Austerlitz et Trafalgar : 1805)
  const seen = new Set([periodLabel(card)]);
  others = [...others].sort(() => rng() - 0.5).filter((c) => !seen.has(periodLabel(c)) && seen.add(periodLabel(c)));
  const distractors = pickDistractors(card, others, difficulty, 3, rng);
  // on trie sur l'année (numérique) — pas sur le libellé, sinon les dates
  // « av. J.-C. » seraient mal ordonnées.
  const opts = [card, ...distractors]
    .sort((a, b) => a.year - b.year)
    .map((c) => ({ id: c.id, label: periodLabel(c) }));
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

function pickCard(cards, state, skillOf, recent, rng = Math.random) {
  const recentIds = new Set((recent || []).slice(-4));
  const pref = cards.filter((c) => !recentIds.has(c.id));
  const from = pref.length ? pref : cards;
  // chaque thématique cochée sort autant, quel que soit son nombre de cartes
  const size = {};
  from.forEach((c) => (size[c._cat] = (size[c._cat] || 0) + 1));
  const weights = from.map((c) => srs.weight(store.getItem(state, skillOf(c), c.id)) / size[c._cat]);
  return weightedPick(from, weights, rng);
}

// --------------------------------------------------------------------------- //
// Fabrique LE jeu de datation, commun à toutes les thématiques : le joueur choisit
// les paquets qui l'intéressent (chips au-dessus du jeu, voir app.js) et les
// cartes sont tirées dans l'union des paquets cochés. Chaque carte reste notée
// sous la compétence de SA thématique (`date_<thème>`), pour que le tableau de
// bord garde le détail par thème.
//
// `themes` : [{ key, emoji, name, cards, periodNoun }] — `periodNoun` est le
// complément des cartes à intervalle (ex. "du règne de") ; les cartes à année
// unique donnent « En quelle année… ».
export function createDateGame({ key, title, themes, selection }) {
  let selected = new Set(selection && selection.length ? selection : themes.map((t) => t.key));
  const nounOf = Object.fromEntries(themes.map((t) => [t.key, t.periodNoun || "de"]));
  const skillOf = (c) => `date_${c._cat}`;

  const pool = () => {
    const seen = new Set();
    const out = [];
    themes.forEach((t) => {
      if (!selected.has(t.key)) return;
      t.cards.forEach((c) => { if (!seen.has(c.id)) { seen.add(c.id); out.push(c); } });
    });
    return out;
  };

  function build(state, recent) {
    const cards = pool();
    const card = pickCard(cards, state, skillOf, recent);
    // Les leurres viennent du même paquet que la bonne réponse : comparer des
    // périodes de règne à des dates de tableaux n'aurait pas de sens.
    const sameTheme = cards.filter((c) => c._cat === card._cat && c.id !== card.id);
    const others = sameTheme.length >= 3 ? sameTheme : cards.filter((c) => c.id !== card.id);
    const options = buildOptions(card, others, settings.difficulty());
    const ranged = card.fin && card.fin !== card.year;
    const noun = nounOf[card._cat] || "de";
    const prompt = !ranged
      ? `En quelle année : <b>${card.label}</b> ?`
      : noun === "de"
        ? `De quand à quand : <b>${card.label}</b> ?`
        : `Quelle est la période ${elide(noun, card.label)}<b>${card.label}</b> ?`;
    return {
      skill: skillOf(card),
      item: card.id,
      prompt,
      stimulus: card.img ? { kind: "image", value: card.img } : { kind: "text" },
      options,
      correct: card.id,
      correctLabel: periodLabel(card),
      explain: `${card.label} : ${periodLabel(card)}`,
    };
  }

  return {
    key, title, build,
    themes, themeMode: "multi",
    selection: () => [...selected],
    setSelection: (keys) => { if (keys.length) selected = new Set(keys); },
  };
}
