// Contrôle des cartes et des cas injustes.
// Lancer :  node tests/run_data.mjs   (ou : npm test)
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { tlAnchor, judge, compare } from "../js/timeline_game.js";
import { buildOptions } from "../js/datequiz.js";
import { reigningAt } from "../js/reign.js";

const root = new URL("../", import.meta.url);
const packs = readdirSync(new URL("data", root)).filter((f) => f.endsWith(".json"))
  .map((f) => [f, JSON.parse(readFileSync(new URL(`data/${f}`, root)))]);
const cards = packs.flatMap(([, c]) => c);
let failures = 0;
function ok(bad, msg) {
  if (!bad.length) console.log("  ok  -", msg);
  else { console.error("  FAIL-", msg, bad.slice(0, 5)); failures++; }
}
const twins = (l) => l.filter((x, i) => l.indexOf(x) !== i);

ok(twins(cards.map((c) => c.id)), "identifiants uniques");
ok(twins(cards.map((c) => tlAnchor(c).event)), "événements tous différents");
ok(cards.filter((c) => /\d{3}/.test(c.label + tlAnchor(c).event)).map((c) => c.label), "aucune date dans une question");
ok(cards.filter((c) => c.img && !existsSync(new URL(c.img, root))).map((c) => c.img), "images présentes");
ok(cards.filter((c) => c.fin && c.fin < c.year).map((c) => c.id), "dates dans le bon ordre");
ok(packs.filter(([, l]) => l.some((c, i) => i && c.year < l[i - 1].year)).map(([f]) => f), "paquets dans l'ordre chronologique");

const at = (y, m) => ({ tl: { event: "x", y, ...(m ? { m } : {}) } });
const line = [at(1804), at(1805, 10), at(1805, 12), at(1810)];
const gaps = (c) => line.concat(0).map((_, i) => i).filter((i) => judge(line, i, c).correct).join();
ok(gaps(at(1805)) === "1,2,3" ? [] : [gaps(at(1805))], "même année sans mois : tous les ordres possibles sont acceptés");
ok(gaps(at(1805, 11)) === "2" ? [] : [gaps(at(1805, 11))], "même année avec mois : une seule place");
ok(compare(at(1805, 12), at(1805, 10)) > 0 && compare(at(1805), at(1805, 10)) === 0 ? [] : ["compare"], "compare : mois connus ou non");

const same = packs.flatMap(([f, l]) => l.flatMap((c) => ["facile", "normal", "difficile"]
  .filter((d) => twins(buildOptions(c, l.filter((x) => x !== c), d).map((o) => o.label)).length).map((d) => `${f} ${c.id} ${d}`)));
ok(same, "Dater : jamais deux réponses identiques");
const rois = packs.find(([f]) => f === "rois_france.json")[1];
ok(reigningAt(rois, 1559).length === 2 ? [] : ["1559"], "année de transition reconnue (Henri II / François II)");

if (failures) { console.error(`${failures} test(s) en échec`); process.exit(1); }
console.log("Tous les tests de données OK");
