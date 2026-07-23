// Catalogue des jeux — assemblé à partir d'une liste de catégories. Chaque
// catégorie (paquet de cartes { id, label, year, fin? }) génère automatiquement
// un jeu Timeline et un jeu Datation ; les rois ont en plus un jeu de règne.
// Une Timeline « mélangée » réunit toutes les cartes.
//
// Exports pour le reste de l'app :
//   GAMES      liste des jeux (nav + cycle de jeu, voir js/app.js)
//   SKILLS     clé de compétence -> libellé (tableau de bord)
//   ITEMS      identifiant d'item -> libellé lisible (détail du tableau de bord)
//   CATEGORIES paquets pour la page Apprendre (voir js/learn.js)
import * as data from "./data.js";
import { createTimelineGame } from "./timeline.js";
import { createDateGame } from "./datequiz.js";
import { createReignGame } from "./reign.js";

export const GAMES = [];
export const SKILLS = {};
export const ITEMS = {};
export const CATEGORIES = [];

export async function ready() {
  await data.load();
  GAMES.length = 0;
  CATEGORIES.length = 0;
  for (const k of Object.keys(SKILLS)) delete SKILLS[k];
  for (const k of Object.keys(ITEMS)) delete ITEMS[k];

  const cats = [
    { key: "rois", emoji: "🏰", name: "Rois de France", cards: data.cache.roisFrance,
      periodNoun: "du règne de", info: "dynastie",
      reign: true, reignTitle: "👑 Quel roi régnait ?",
      reignQuestion: (y) => `Quel roi régnait en <b>${y}</b> ?` },
    { key: "presidents", emoji: "🇫🇷", name: "Présidents de la Ve République", cards: data.cache.presidents,
      periodNoun: "de la présidence de",
      reign: true, reignTitle: "🗳️ Qui présidait ?",
      reignQuestion: (y) => `Qui présidait la France en <b>${y}</b> ?` },
    { key: "empereurs", emoji: "🏛️", name: "Empereurs romains", cards: data.cache.empereursRomains,
      periodNoun: "du règne de",
      reign: true, reignTitle: "⚜️ Quel empereur régnait ?",
      reignQuestion: (y) => `Quel empereur romain régnait en <b>${y}</b> ?` },
    { key: "decouvertes", emoji: "🔬", name: "Découvertes & inventions", cards: data.cache.decouvertes,
      periodNoun: "de" },
    { key: "evenements", emoji: "⚔️", name: "Grands événements", cards: data.cache.evenements,
      periodNoun: "de" },
    { key: "batailles", emoji: "🛡️", name: "Batailles célèbres", cards: data.cache.batailles,
      periodNoun: "de" },
    { key: "monuments", emoji: "🕌", name: "Monuments & merveilles", cards: data.cache.monuments,
      periodNoun: "de construction de" },
    { key: "peinture", emoji: "🎨", name: "Chefs-d'œuvre de la peinture", cards: data.cache.peinture,
      periodNoun: "de" },
    { key: "compositeurs", emoji: "🎼", name: "Compositeurs", cards: data.cache.compositeurs,
      periodNoun: "de la vie de" },
    { key: "ecrivains", emoji: "✍️", name: "Écrivains", cards: data.cache.ecrivains,
      periodNoun: "de la vie de" },
  ];

  const all = [];
  for (const cat of cats) {
    const cards = cat.cards;
    cards.forEach((c) => (ITEMS[c.id] = c.label));
    all.push(...cards);

    const friseSkill = `frise_${cat.key}`;
    const dateSkill = `date_${cat.key}`;
    SKILLS[friseSkill] = `${cat.emoji} ${cat.name} — frise`;
    SKILLS[dateSkill] = `${cat.emoji} ${cat.name} — dates`;

    GAMES.push(
      createTimelineGame({
        key: `timeline_${cat.key}`,
        title: `${cat.emoji} ${cat.name}`,
        sub: "Timeline — place la carte sur la frise",
        skill: friseSkill,
        cards,
      }),
      createDateGame({
        key: `date_${cat.key}`,
        title: `📅 Dater — ${cat.name}`,
        sub: "Retrouve la date",
        skill: dateSkill,
        cards,
        periodNoun: cat.periodNoun,
      })
    );

    if (cat.reign) {
      const reignSkill = `regne_${cat.key}`;
      SKILLS[reignSkill] = `${cat.emoji} ${cat.name} — qui régnait`;
      GAMES.push(
        createReignGame({
          key: `reign_${cat.key}`,
          title: cat.reignTitle,
          sub: "On donne une année, trouve la bonne personne",
          skill: reignSkill,
          cards,
          question: cat.reignQuestion,
        })
      );
    }

    CATEGORIES.push({ title: `${cat.emoji} ${cat.name}`, cards, info: cat.info });
  }

  // Timeline mélangée : toutes les cartes, tous domaines confondus.
  SKILLS.frise_mixte = "🌍 Timeline mélangée — frise";
  GAMES.push(
    createTimelineGame({
      key: "timeline_mixte",
      title: "🌍 Timeline mélangée",
      sub: "Toutes catégories confondues",
      skill: "frise_mixte",
      cards: all,
    })
  );
}
