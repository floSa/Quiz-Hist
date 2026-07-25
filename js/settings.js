// Réglages globaux (persistés en localStorage). Pour l'instant : la difficulté,
// qui s'applique à TOUS les quiz (un seul sélecteur, dans la barre latérale).
const KEY = "quizhisto.difficulty.v1";
const LEVELS = ["facile", "normal", "difficile"];

let _difficulty = null;

export function difficulty() {
  if (_difficulty === null) {
    const v = localStorage.getItem(KEY);
    _difficulty = LEVELS.includes(v) ? v : "normal";
  }
  return _difficulty;
}

export function setDifficulty(v) {
  if (!LEVELS.includes(v)) return;
  _difficulty = v;
  localStorage.setItem(KEY, v);
}

// Thématiques cochées dans un jeu (Dater, Qui régnait…), retenues d'une session
// à l'autre. Retourne [] si rien n'est mémorisé — au jeu de choisir son défaut.
const SEL_KEY = (game) => `quizhisto.selection.${game}.v1`;

export function getSelection(game) {
  try {
    const v = JSON.parse(localStorage.getItem(SEL_KEY(game)));
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch (e) {
    return [];
  }
}

export function setSelection(game, keys) {
  localStorage.setItem(SEL_KEY(game), JSON.stringify(keys));
}

export const DIFFICULTY_LEVELS = [
  { key: "facile", label: "🟢 Facile" },
  { key: "normal", label: "🟡 Normal" },
  { key: "difficile", label: "🔴 Difficile" },
];
