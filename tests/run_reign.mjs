// Tests du jeu de règne (js/reign.js), fonctions pures.
// Lancer :  node tests/run_reign.mjs   (ou : npm test)
import { reigningAt, unambiguousYear } from "../js/reign.js";

let failures = 0;
function ok(cond, msg) {
  if (cond) console.log("  ok  -", msg);
  else { console.error("  FAIL-", msg); failures++; }
}

const cards = [
  { id: "a", label: "A", year: 1000, fin: 1050 },
  { id: "b", label: "B", year: 1050, fin: 1060 }, // frontière 1050 partagée avec A
  { id: "c", label: "C", year: 1200, fin: 1201 }, // règne très court
];

// --- reigningAt ---
ok(reigningAt(cards, 1025).map((c) => c.id).join() === "a", "1025 → A seul");
ok(reigningAt(cards, 1050).map((c) => c.id).sort().join() === "a,b", "1050 → frontière partagée A et B");
ok(reigningAt(cards, 1100).length === 0, "1100 → aucun règne (trou)");

// --- unambiguousYear ---
const rng0 = () => 0; // borne basse
const rng1 = () => 0.999; // borne haute
const yA = unambiguousYear(cards[0], rng0);
ok(yA > 1000 && yA < 1050, "année strictement à l'intérieur du règne");
ok(reigningAt(cards, yA).length === 1, "cette année n'est couverte que par un règne");
const yAhi = unambiguousYear(cards[0], rng1);
ok(yAhi > 1000 && yAhi < 1050, "borne haute reste strictement à l'intérieur");
ok(unambiguousYear(cards[2]) === 1200, "règne trop court → repli sur l'année de début");

console.log("");
if (failures) { console.error(`${failures} test(s) en échec`); process.exit(1); }
console.log("Tous les tests reign OK");
