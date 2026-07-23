// Persistance de la progression (mono-utilisateur) dans localStorage.
import * as srs from "./srs.js";

const KEY = "quizhisto.progress.v1";

export function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && typeof d === "object" && !Array.isArray(d)) {
      d.items = d.items || {};
      return d;
    }
  } catch (e) {
    /* JSON corrompu → repart de zéro */
  }
  return { items: {} };
}

export function save(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function itemKey(skill, id) {
  return `${skill}:${id}`;
}

export function getItem(state, skill, id) {
  return state.items[itemKey(skill, id)] || srs.newItem();
}

export function record(state, skill, id, correct, now) {
  const updated = srs.review(getItem(state, skill, id), correct, now);
  state.items[itemKey(skill, id)] = updated;
  save(state);
  return updated;
}

export function reset() {
  localStorage.removeItem(KEY);
}
