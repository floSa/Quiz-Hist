// Tests du moteur Datation (js/datequiz.js), fonctions pures.
// Lancer :  node tests/run_datequiz.mjs   (ou : npm test)
import { pickDistractors, buildOptions } from "../js/datequiz.js";
import { periodLabel } from "../js/format.js";

let failures = 0;
function ok(cond, msg) {
  if (cond) {
    console.log("  ok  -", msg);
  } else {
    console.error("  FAIL-", msg);
    failures++;
  }
}

// rng déterministe (ne sert qu'en mode "normal", non testé pour l'ordre ici)
const rng = () => 0.5;

const cards = [
  { id: "a", label: "A", year: 1000, fin: 1010 },
  { id: "b", label: "B", year: 1100, fin: 1110 },
  { id: "c", label: "C", year: 1200, fin: 1210 },
  { id: "d", label: "D", year: 1300, fin: 1310 },
  { id: "e", label: "E", year: 1900, fin: 1910 },
];

// --- periodLabel ---
ok(periodLabel({ year: 1643, fin: 1715 }) === "1643 – 1715", "période avec fin");
ok(periodLabel({ year: 800 }) === "800", "période sans fin");
ok(periodLabel({ year: -753 }) === "753 av. J.-C.", "année avant notre ère");

// --- pickDistractors ---
const card = cards[0]; // A (1000)
const others = cards.slice(1);
const facile = pickDistractors(card, others, "facile", 3, rng);
ok(facile.length === 3, "facile → 3 leurres");
ok(facile.some((c) => c.id === "e"), "facile inclut le plus éloigné (E, 1900)");
const difficile = pickDistractors(card, others, "difficile", 3, rng);
ok(difficile.length === 3, "difficile → 3 leurres");
ok(difficile.map((c) => c.id).sort().join() === "b,c,d", "difficile → les 3 plus proches (B,C,D)");
ok(!difficile.some((c) => c.id === "e"), "difficile exclut le plus éloigné");

// --- buildOptions ---
const opts = buildOptions(card, others, "difficile", rng);
ok(opts.length === 4, "4 options (bonne + 3 leurres)");
ok(opts.some((o) => o.id === "a"), "la bonne carte est toujours présente");
const years = opts.map((o) => parseInt(o.label, 10));
const sorted = [...years].every((y, i) => i === 0 || y >= years[i - 1]);
ok(sorted, "options triées chronologiquement");
ok(new Set(opts.map((o) => o.id)).size === 4, "pas de doublon d'option");

console.log("");
if (failures) {
  console.error(`${failures} test(s) en échec`);
  process.exit(1);
}
console.log("Tous les tests datequiz OK");
