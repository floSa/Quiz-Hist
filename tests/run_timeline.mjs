// Tests du moteur Timeline (js/timeline.js), fonctions pures.
// Lancer :  node tests/run_timeline.mjs   (ou : npm test)
import { gapsFor, correctGapIndex, selectDisplayedGaps, insertSorted } from "../js/timeline.js";

let failures = 0;
function ok(cond, msg) {
  if (cond) {
    console.log("  ok  -", msg);
  } else {
    console.error("  FAIL-", msg);
    failures++;
  }
}

const tl = [
  { id: "a", label: "A", year: 1000 },
  { id: "b", label: "B", year: 1100 },
  { id: "c", label: "C", year: 1300 },
];

// --- gapsFor ---
ok(gapsFor([]).length === 1, "frise vide → 1 seul trou");
const gaps = gapsFor(tl);
ok(gaps.length === tl.length + 1, "N ancres → N+1 trous");
ok(gaps[0].label.startsWith("Avant"), "premier trou = avant la première ancre");
ok(gaps[gaps.length - 1].label.startsWith("Après"), "dernier trou = après la dernière ancre");
ok(gaps[1].label.includes("A") && gaps[1].label.includes("B"), "trou intermédiaire cite les deux ancres");

// --- correctGapIndex ---
ok(correctGapIndex(tl, 900) === 0, "avant la première ancre → trou 0");
ok(correctGapIndex(tl, 1050) === 1, "entre A et B → trou 1");
ok(correctGapIndex(tl, 1200) === 2, "entre B et C → trou 2");
ok(correctGapIndex(tl, 1400) === 3, "après la dernière ancre → dernier trou");

// --- selectDisplayedGaps ---
const bigTl = Array.from({ length: 10 }, (_, i) => ({ id: `x${i}`, label: `X${i}`, year: 1000 + i * 10 }));
const bigGaps = gapsFor(bigTl); // 11 trous
const correctIdx = 5;
ok(bigGaps.length === 11, "10 ancres → 11 trous (préalable du test)");

const facile = selectDisplayedGaps(bigGaps, correctIdx, "facile", 4);
ok(facile.length === 4, "facile → 4 options affichées");
ok(facile.some((g) => g.index === correctIdx), "le bon trou est toujours présent (facile)");
const distFacile = facile.filter((g) => g.index !== correctIdx).map((g) => Math.abs(g.index - correctIdx));
ok(Math.min(...distFacile) >= 4, "facile → distracteurs éloignés du bon trou");

const difficile = selectDisplayedGaps(bigGaps, correctIdx, "difficile", 4);
ok(difficile.length === 4, "difficile → 4 options affichées");
ok(difficile.some((g) => g.index === correctIdx), "le bon trou est toujours présent (difficile)");
const distDiff = difficile.filter((g) => g.index !== correctIdx).map((g) => Math.abs(g.index - correctIdx));
ok(Math.max(...distDiff) <= 3, "difficile → distracteurs proches du bon trou");

ok(selectDisplayedGaps(gaps, 1, "normal", 4).length === gaps.length, "peu de trous (≤ max) → tout est affiché sans filtrage");

const sortedCheck = facile.every((g, i) => i === 0 || g.index > facile[i - 1].index);
ok(sortedCheck, "les options affichées restent triées chronologiquement");

// --- insertSorted ---
const withD = insertSorted(tl, { id: "d", label: "D", year: 1200 });
ok(withD.length === 4 && withD[2].id === "d", "insertion à la bonne place (milieu)");
const withE = insertSorted(tl, { id: "e", label: "E", year: 900 });
ok(withE[0].id === "e", "insertion avant la première ancre");
const withF = insertSorted(tl, { id: "f", label: "F", year: 1400 });
ok(withF[withF.length - 1].id === "f", "insertion après la dernière ancre");
ok(tl.length === 3, "insertSorted ne mute pas la frise d'origine");

console.log("");
if (failures) {
  console.error(`${failures} test(s) en échec`);
  process.exit(1);
}
console.log("Tous les tests timeline OK");
