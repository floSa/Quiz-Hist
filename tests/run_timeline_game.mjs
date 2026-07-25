// Tests du jeu Timeline interactif (js/timeline_game.js), fonctions pures.
// Lancer :  node tests/run_timeline_game.mjs   (ou : npm test)
import { pickInitial, pickNext, judge, tlAnchor, tlKey, tlDateLabel, gapFor } from "../js/timeline_game.js";

let failures = 0;
function ok(cond, msg) {
  if (cond) console.log("  ok  -", msg);
  else { console.error("  FAIL-", msg); failures++; }
}

// rng déterministe : rejoue une liste de valeurs.
const seq = (vals) => { let i = 0; return () => vals[i++ % vals.length]; };

const cards = [
  { id: "a", label: "A", year: 1000 },
  { id: "b", label: "B", year: 1100 },
  { id: "c", label: "C", year: 1200 },
  { id: "d", label: "D", year: 1300 },
];

// --- pickInitial ---
const [p, q] = pickInitial(cards, seq([0, 0])); // i=0 ; j=0→1
ok(p.id === "a" && q.id === "b", "pickInitial tire deux cartes et les trie");
ok(p.year <= q.year, "pickInitial : résultat trié chronologiquement");

// distinctes même quand rng pointe deux fois le même indice
for (const v of [0, 0.25, 0.5, 0.75, 0.99]) {
  const [x, y] = pickInitial(cards, seq([v, v]));
  ok(x.id !== y.id, `pickInitial : cartes distinctes (rng=${v})`);
}

// --- pickNext ---
const placed = new Set(["a", "c"]);
const n = pickNext(cards, placed, seq([0]));
ok(n && !placed.has(n.id), "pickNext ne repioche pas une carte déjà posée");
ok(pickNext(cards, new Set(["a", "b", "c", "d"]), seq([0])) === null, "pickNext : paquet épuisé → null");

// --- judge ---
const tl = [
  { id: "a", label: "A", year: 1000 },
  { id: "c", label: "C", year: 1200 },
];
ok(judge(tl, 1, { year: 1100 }).correct === true, "judge : bon trou (au milieu)");
const j0 = judge(tl, 0, { year: 1100 });
ok(j0.correct === false && j0.correctGap === 1, "judge : mauvais trou → signale le bon");
ok(judge(tl, 0, { year: 900 }).correct === true, "judge : placement avant la première carte");
ok(judge(tl, 2, { year: 1500 }).correct === true, "judge : placement après la dernière carte");

// --- ancrage Timeline (tl) ---
const withTl = { id: "z", label: "Z", year: 1848, fin: 1852, tl: { event: "Coup d'État", y: 1851, m: 12 } };
ok(tlAnchor(withTl).event === "Coup d'État", "tlAnchor : utilise l'événement de tl");
ok(tlAnchor(withTl).y === 1851, "tlAnchor : utilise l'année de tl, pas year");
ok(tlAnchor({ id: "p", label: "P", year: 1789 }).event === "P", "tlAnchor : sans tl → retombe sur label/year");
ok(tlDateLabel(withTl) === "décembre 1851", "tlDateLabel : mois + année quand m présent");
ok(tlDateLabel({ year: 1789 }) === "1789", "tlDateLabel : année seule sans mois");

// deux cartes la même année, départagées par le mois
const desch = { id: "d1", tl: { event: "Deschanel", y: 1920, m: 5 } };
const mill = { id: "m1", tl: { event: "Millerand", y: 1920, m: 9 } };
ok(tlKey(desch) < tlKey(mill), "tlKey : mai 1920 avant septembre 1920");
const line = [desch, mill]; // frise triée
ok(gapFor(line, { tl: { y: 1920, m: 7 } }) === 1, "gapFor : juillet 1920 s'insère entre mai et septembre");
ok(gapFor(line, { tl: { y: 1920, m: 3 } }) === 0, "gapFor : mars 1920 avant les deux");

console.log("");
if (failures) { console.error(`${failures} test(s) en échec`); process.exit(1); }
console.log("Tous les tests timeline_game OK");
