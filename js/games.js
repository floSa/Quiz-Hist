// Catalogue des jeux. Un jeu = un MÉCANISME, pas une thématique : la thématique
// est un simple filtre que le joueur choisit dans le jeu (chips au-dessus du
// plateau). D'où trois jeux seulement, chacun ouvert à toutes les thématiques
// pertinentes :
//   🎴 Timeline      écran dédié (js/timeline_game.js), multi-thématiques
//   📅 Dater         QCM, multi-thématiques
//   👑 Qui régnait ? QCM, une thématique de personnes à la fois
//
// Exports pour le reste de l'app :
//   GAMES      liste des jeux QCM (nav + cycle de jeu, voir js/app.js)
//   THEMES     paquets { key, emoji, name, skill, cards } pour la Timeline
//   SKILLS     clé de compétence -> libellé (tableau de bord)
//   ITEMS      identifiant d'item -> libellé lisible (détail du tableau de bord)
//   CATEGORIES paquets pour la page Apprendre (voir js/learn.js)
import * as data from "./data.js";
import * as settings from "./settings.js";
import { createDateGame } from "./datequiz.js";
import { createReignGame } from "./reign.js";

export const GAMES = [];
export const THEMES = [];
export const SKILLS = {};
export const ITEMS = {};
export const CATEGORIES = [];

export async function ready() {
  await data.load();
  GAMES.length = 0;
  THEMES.length = 0;
  CATEGORIES.length = 0;
  for (const k of Object.keys(SKILLS)) delete SKILLS[k];
  for (const k of Object.keys(ITEMS)) delete ITEMS[k];

  const cats = [
    { key: "rois", emoji: "🏰", name: "Rois de France", cards: data.cache.roisFrance,
      periodNoun: "du règne de", info: "dynastie",
      reign: true, reignQuestion: "Qui régnait sur la France ?" },
    { key: "presidents", emoji: "🇫🇷", name: "Présidents de la République", cards: data.cache.presidents,
      periodNoun: "de la présidence de",
      reign: true, reignQuestion: "Qui présidait la République française ?" },
    { key: "empereurs", emoji: "🏛️", name: "Empereurs romains", cards: data.cache.empereursRomains,
      periodNoun: "du règne de",
      reign: true, reignQuestion: "Qui régnait sur l'Empire romain ?" },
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

  const dateThemes = [];
  const reignThemes = [];

  for (const cat of cats) {
    const cards = cat.cards;
    // On étiquette chaque carte avec sa catégorie : les jeux mélangent plusieurs
    // paquets et doivent savoir sous quelle compétence noter chaque réponse.
    cards.forEach((c) => {
      ITEMS[c.id] = c.label;
      c._cat = cat.key;
    });

    SKILLS[`frise_${cat.key}`] = `${cat.emoji} ${cat.name} — frise`;
    SKILLS[`date_${cat.key}`] = `${cat.emoji} ${cat.name} — dates`;

    const theme = { key: cat.key, emoji: cat.emoji, name: cat.name, cards };
    THEMES.push({ ...theme, skill: `frise_${cat.key}` });
    dateThemes.push({ ...theme, periodNoun: cat.periodNoun });

    if (cat.reign) {
      SKILLS[`regne_${cat.key}`] = `${cat.emoji} ${cat.name} — qui régnait`;
      reignThemes.push({ ...theme, question: cat.reignQuestion });
    }

    CATEGORIES.push({ title: `${cat.emoji} ${cat.name}`, cards, info: cat.info });
  }

  GAMES.push(
    createDateGame({
      key: "dater",
      title: "📅 Dater",
      themes: dateThemes,
      selection: settings.getSelection("dater"),
    }),
    createReignGame({
      key: "reign",
      title: "👑 Qui régnait ?",
      themes: reignThemes,
      selection: settings.getSelection("reign"),
    })
  );
}
