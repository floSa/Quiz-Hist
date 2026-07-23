// Catalogue des jeux.
//
// Contrat attendu pour un jeu (voir js/app.js) :
//   {
//     key, title, sub,
//     build(state, recent) => Question,
//     onAnswered?(question, correct) => void,   // optionnel : réagir à l'issue d'une manche
//   }
//
// Une Question :
//   {
//     skill:   "cle_competence",      // ex. "roi_france" — sert de préfixe srs
//     item:    "identifiant_item",    // ex. "hugues-capet" — la connaissance suivie
//     prompt:  "Énoncé de la question",
//     stimulus: { kind: "text" } | { kind: "image", value: "url_ou_chemin" },
//     options: [{ id, label }, ...],  // QCM
//     correct: "id_de_la_bonne_option",
//     explain: "précision optionnelle affichée après la réponse",
//   }
//
// `SKILLS` associe chaque clé de compétence à un libellé pour le tableau de bord.
// `ITEMS` associe chaque identifiant d'item à son libellé lisible (idem, pour
// le détail par connaissance du tableau de bord).
import * as data from "./data.js";
import { createTimelineGame } from "./timeline.js";
import { createDateGame } from "./datequiz.js";

export const GAMES = [];
export const SKILLS = {};
export const ITEMS = {};

export async function ready() {
  await data.load();

  GAMES.length = 0;
  SKILLS.frise_rois = "🏰 Rois de France — frise";
  SKILLS.date_rois = "🏰 Rois de France — dates";

  const roisFranceCards = data.cache.roisFrance.map((r) => ({ id: r.id, label: r.label, year: r.debut, fin: r.fin, img: r.img }));
  roisFranceCards.forEach((c) => (ITEMS[c.id] = c.label));

  GAMES.push(
    createTimelineGame({
      key: "timeline_rois_france",
      title: "🏰 Rois de France",
      sub: "Timeline — place le roi sur la frise",
      skill: "frise_rois",
      cards: roisFranceCards,
    }),
    createDateGame({
      key: "date_rois_france",
      title: "📅 Dater les rois",
      sub: "Rois de France — retrouve la période de règne",
      skill: "date_rois",
      cards: roisFranceCards,
      noun: "du règne de",
    })
  );
}
