// Jeu Timeline INTERACTIF (le vrai jeu de plateau, pas un QCM).
//
// Déroulé : un écran de départ où l'on choisit un mode (mort subite / infini) et
// une ou plusieurs thématiques ; on démarre ; deux cartes tirées au hasard
// forment la frise ; on pioche une carte (image + ÉVÉNEMENT, sans sa date) et on
// la place dans n'importe quel trou de la frise (au début, à la fin, ou entre
// deux cartes). La date n'est révélée qu'après le placement.
//
// Point Timeline : Timeline exige un ÉVÉNEMENT précisément daté, pas une période.
// Chaque carte garde son intervalle { year, fin } (pour Dater / Qui régnait) mais
// porte, pour ce jeu, un ancrage `tl = { event, y, m? }` : le fait marquant, son
// année, et son mois (facultatif — pour départager deux cartes de la même année,
// ex. Deschanel / Millerand en 1920). À défaut de `tl`, la carte est déjà un
// point (bataille, découverte…) et on retombe sur { label, year }.
//
//   • Mort subite  : la première erreur arrête la partie (on montre le bon trou).
//   • Infini       : une carte mal placée est quand même remise au bon endroit,
//                    signalée par un voile rouge, et la partie continue jusqu'à
//                    MAX_CARDS cartes.
//
// Le module pilote son propre écran (#timeline). Les placements sont notés via le
// callback onScore (compétence frise_<thème>, item = id de la carte).
import * as games from "./games.js";
import { formatYear } from "./format.js";

export const MAX_CARDS = 50; // plafond du mode infini ("une cinquantaine")

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

// --------------------------------------------------------------------------- //
// Fonctions pures (testées dans tests/run_timeline_game.mjs)

// Ancrage Timeline d'une carte : { y, m, event }. Utilise `tl` si présent, sinon
// retombe sur le couple { year, label } (cartes déjà ponctuelles).
export function tlAnchor(card) {
  if (card.tl) return { y: card.tl.y, m: card.tl.m || null, event: card.tl.event };
  return { y: card.year, m: null, event: card.label };
}

// Clé triable d'une carte (année + fraction de mois si connu).
export function tlKey(card) {
  const a = tlAnchor(card);
  return a.y + (a.m ? (a.m - 0.5) / 12 : 0);
}

// Libellé de la date révélée : « mai 2017 » si le mois est connu, sinon « 2017 ».
export function tlDateLabel(card) {
  const a = tlAnchor(card);
  return a.m ? `${MOIS[a.m - 1]} ${formatYear(a.y)}` : formatYear(a.y);
}

// Avant (< 0), après (> 0) ou indécidable (0) : même année, et pas de mois connu
// pour les deux.
export function compare(a, b) {
  const A = tlAnchor(a), B = tlAnchor(b);
  return A.y - B.y || (A.m && B.m ? A.m - B.m : 0);
}

// Un trou correct pour insérer `card` dans une frise triée : juste avant la
// première carte sûrement plus récente.
export function gapFor(timeline, card) {
  const i = timeline.findIndex((t) => compare(card, t) < 0);
  return i < 0 ? timeline.length : i;
}

// Deux cartes distinctes tirées au hasard, triées chronologiquement : la frise
// de départ. Suppose au moins deux cartes dans le paquet.
export function pickInitial(cards, rng = Math.random) {
  const i = Math.floor(rng() * cards.length);
  let j = Math.floor(rng() * (cards.length - 1));
  if (j >= i) j++; // garantit j !== i
  return [cards[i], cards[j]].sort((a, b) => tlKey(a) - tlKey(b));
}

// Une carte au hasard parmi celles pas encore posées (null si le paquet est
// épuisé).
export function pickNext(cards, placedIds, rng = Math.random) {
  let left = cards.filter((c) => !placedIds.has(c.id));
  if (!left.length) return null;
  // la thématique d'abord : sinon les 41 rois sortent trois fois plus souvent que
  // les peintures
  const cats = [...new Set(left.map((c) => c._cat))];
  const cat = cats[Math.floor(rng() * cats.length)];
  left = left.filter((c) => c._cat === cat);
  return left[Math.floor(rng() * left.length)];
}

// Verdict d'un placement : rien de plus récent avant, rien de plus ancien après.
// Entre deux faits de la même année qu'on ne sait pas départager, les deux ordres
// sont donc bons ; la carte reste là où le joueur l'a mise.
export function judge(timeline, gapIndex, card) {
  const correct =
    timeline.slice(0, gapIndex).every((t) => compare(t, card) <= 0) &&
    timeline.slice(gapIndex).every((t) => compare(t, card) >= 0);
  return { correct, correctGap: correct ? gapIndex : gapFor(timeline, card) };
}

// --------------------------------------------------------------------------- //
// Contrôleur (état + DOM). onScore(skill, item, correct) note la maîtrise.
export function create(container, { onScore } = {}) {
  const emojiOf = {};
  const nameOf = {};
  let S = null; // état de la partie en cours (null hors partie)

  const el = (tag, cls, html) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };

  // --- Écran de départ ------------------------------------------------------ //
  function open() {
    S = null;
    const themes = games.THEMES;
    themes.forEach((t) => { emojiOf[t.key] = t.emoji; nameOf[t.key] = t.name; });
    const chosen = new Set(themes.map((t) => t.key)); // toutes cochées par défaut
    let mode = "sudden";

    container.innerHTML = "";
    const wrap = el("div", "tl-setup");
    wrap.appendChild(el("h1", null, "🎴 Timeline"));
    wrap.appendChild(el("p", "muted",
      "Place chaque événement au bon endroit de la frise, sans connaître sa date. " +
      "Choisis un mode et tes thématiques, puis lance la partie."));

    // Mode
    wrap.appendChild(el("h3", "tl-lbl", "Mode de jeu"));
    const modes = el("div", "tl-modes");
    const MODES = [
      { key: "sudden", label: "☠️ Mort subite", sub: "La première erreur arrête la partie" },
      { key: "infinite", label: "♾️ Infini", sub: `Les erreurs sont corrigées, on enchaîne jusqu'à ${MAX_CARDS} cartes` },
    ];
    MODES.forEach((m) => {
      const b = el("button", "tl-mode" + (m.key === mode ? " active" : ""),
        `<span class="tl-mode-t">${m.label}</span><span class="tl-mode-s">${m.sub}</span>`);
      b.onclick = () => {
        mode = m.key;
        modes.querySelectorAll(".tl-mode").forEach((x) => x.classList.toggle("active", x === b));
      };
      modes.appendChild(b);
    });
    wrap.appendChild(modes);

    // Thématiques
    wrap.appendChild(el("h3", "tl-lbl", "Thématiques des cartes"));
    const bar = el("div", "tl-themebar");
    const allBtn = el("button", "tl-theme tl-theme-all active", "🌍 Toutes");
    bar.appendChild(allBtn);
    const themeBtns = {};
    themes.forEach((t) => {
      const b = el("button", "tl-theme active", `${t.emoji} ${t.name}`);
      b.onclick = () => {
        chosen.has(t.key) ? chosen.delete(t.key) : chosen.add(t.key);
        b.classList.toggle("active", chosen.has(t.key));
        syncAll();
        refreshStart();
      };
      themeBtns[t.key] = b;
      bar.appendChild(b);
    });
    allBtn.onclick = () => {
      const turnOn = chosen.size < themes.length; // sinon on décoche tout
      chosen.clear();
      if (turnOn) themes.forEach((t) => chosen.add(t.key));
      themes.forEach((t) => themeBtns[t.key].classList.toggle("active", chosen.has(t.key)));
      syncAll();
      refreshStart();
    };
    function syncAll() {
      allBtn.classList.toggle("active", chosen.size === themes.length);
    }
    wrap.appendChild(bar);

    // Démarrer
    const startBtn = el("button", "tl-start", "Démarrer la partie ▸");
    const count = el("span", "tl-count muted", "");
    const refreshStart = () => {
      const pool = poolFor(chosen);
      startBtn.disabled = pool.length < 2;
      count.textContent = pool.length < 2
        ? "Sélectionne au moins une thématique (2 cartes minimum)."
        : `${pool.length} cartes dans le paquet.`;
    };
    startBtn.onclick = () => start(mode, chosen);
    const foot = el("div", "tl-startrow");
    foot.appendChild(startBtn);
    foot.appendChild(count);
    wrap.appendChild(foot);

    container.appendChild(wrap);
    refreshStart();
  }

  function poolFor(chosen) {
    const seen = new Set();
    const pool = [];
    games.THEMES.forEach((t) => {
      if (!chosen.has(t.key)) return;
      t.cards.forEach((c) => {
        if (!seen.has(c.id)) { seen.add(c.id); pool.push(c); }
      });
    });
    return pool;
  }

  // --- Partie --------------------------------------------------------------- //
  function start(mode, chosen) {
    const pool = poolFor(chosen);
    const [a, b] = pickInitial(pool);
    S = {
      mode,
      pool,
      timeline: [a, b].map((c) => ({ ...c, wrong: false })).sort((x, y) => tlKey(x) - tlKey(y)),
      pending: null,
      placedIds: new Set([a.id, b.id]),
      ok: 0,
      errors: 0,
      over: false,
    };
    drawNext();
    renderBoard();
  }

  function drawNext() {
    S.pending = pickNext(S.pool, S.placedIds);
  }

  function place(gapIndex) {
    if (!S || S.over || !S.pending) return;
    const card = S.pending;
    const { correct, correctGap } = judge(S.timeline, gapIndex, card);
    if (onScore) onScore(`frise_${card._cat}`, card.id, correct);

    if (correct) S.ok++;
    else S.errors++;

    if (!correct && S.mode === "sudden") {
      // Mort subite : on montre le bon trou puis la partie s'arrête.
      S.over = true;
      renderBoard({ reveal: { chosen: gapIndex, correct: correctGap, card } });
      return;
    }

    // Sinon (bon coup, ou erreur en mode infini) : la carte rejoint la frise à sa
    // vraie place (correctGap), marquée « wrong » si elle avait été mal posée. On
    // insère l'objet carte complet (image, événement, thème conservés).
    const next = [...S.timeline];
    next.splice(correctGap, 0, { ...card, wrong: !correct });
    S.timeline = next;
    S.placedIds.add(card.id);

    if (S.timeline.length >= MAX_CARDS || !pickNext(S.pool, S.placedIds)) {
      S.over = true;
      renderBoard({ flash: { card, correct } });
      return;
    }
    drawNext();
    renderBoard({ flash: { card, correct } });
  }

  function restart() {
    if (S) start(S.mode, new Set(uniqueCats(S.pool)));
  }
  const uniqueCats = (pool) => [...new Set(pool.map((c) => c._cat))];

  // --- Rendu ---------------------------------------------------------------- //
  function renderBoard(fx = {}) {
    container.innerHTML = "";
    const view = el("div", "tl-play");

    // En-tête : mode, score, erreurs + quitter
    const head = el("div", "tl-head");
    const modeLbl = S.mode === "sudden" ? "☠️ Mort subite" : "♾️ Infini";
    head.appendChild(el("span", "tl-badge", modeLbl));
    head.appendChild(el("span", "tl-stat", `✅ ${S.ok}`));
    if (S.mode === "infinite") head.appendChild(el("span", "tl-stat", `❌ ${S.errors}`));
    head.appendChild(el("span", "tl-stat muted", `${S.timeline.length} cartes`));
    const quit = el("button", "tl-quit", "Quitter");
    quit.onclick = open;
    head.appendChild(quit);
    view.appendChild(head);

    // Carte à placer (image + événement, sans date) — masquée si partie finie.
    if (!S.over && S.pending) view.appendChild(pendingCard(S.pending));

    // Frise
    const board = el("div", "tl-board");
    const reveal = fx.reveal;
    for (let i = 0; i <= S.timeline.length; i++) {
      const gap = el("button", "tl-gap", '<span class="tl-plus">+</span>');
      gap.disabled = S.over || !S.pending;
      gap.onclick = () => place(i);
      if (reveal) {
        if (i === reveal.correct) gap.classList.add("gap-correct");
        if (i === reveal.chosen && reveal.chosen !== reveal.correct) gap.classList.add("gap-wrong");
      }
      board.appendChild(gap);
      if (i < S.timeline.length) board.appendChild(cardChip(S.timeline[i], fx));
    }
    view.appendChild(board);

    // Pied : feedback / fin de partie
    view.appendChild(footer(fx));
    container.appendChild(view);
    fitBoard();
    const seen = board.querySelector(".gap-correct, .just-ok, .just-ko");
    if (seen) seen.scrollIntoView({ block: "center" });
  }

  // Cartes aussi grandes que possible tant que toute la frise tient à l'écran ;
  // en dessous de la taille mini, la frise défile (la carte à placer reste fixe).
  function fitBoard() {
    const board = container.querySelector(".tl-board");
    if (!board) return;
    const n = S.timeline.length;
    const gap = matchMedia("(pointer: coarse)").matches ? 34 : 28;
    const min = innerWidth <= 900 ? 84 : 104;
    let w = 300;
    for (; w > min; w -= 4) {
      const perRow = Math.floor((board.clientWidth - gap - 8) / (w + gap + 6));
      if (perRow >= 1 && Math.ceil(n / perRow) * (w * 1.36 + 34) <= board.clientHeight) break;
    }
    board.style.setProperty("--w", `${w}px`);
    board.style.setProperty("--g", `${gap}px`);
  }
  window.addEventListener("resize", fitBoard);

  function imageOrPlaceholder(card, cls) {
    if (card.img) {
      const img = el("img", cls);
      img.src = card.img;
      img.alt = tlAnchor(card).event;
      return img;
    }
    return el("div", `${cls} tl-noimg`, emojiOf[card._cat] || "🃏");
  }

  function pendingCard(card) {
    const box = el("div", "tl-pending");
    box.appendChild(el("div", "tl-pending-lbl muted", "À placer sur la frise"));
    const c = el("div", "tl-pcard");
    c.appendChild(imageOrPlaceholder(card, "tl-pimg"));
    const meta = el("div", "tl-pmeta");
    meta.appendChild(el("div", "tl-pname", tlAnchor(card).event));
    meta.appendChild(el("div", "tl-ptag muted", `${emojiOf[card._cat] || ""} ${nameOf[card._cat] || ""}`.trim()));
    c.appendChild(meta);
    box.appendChild(c);
    return box;
  }

  function cardChip(c, fx) {
    const chip = el("div", "tl-card" + (c.wrong ? " wrong" : ""));
    if (fx.flash && fx.flash.card.id === c.id) chip.classList.add(fx.flash.correct ? "just-ok" : "just-ko");
    chip.appendChild(imageOrPlaceholder(c, "tl-cimg"));
    chip.appendChild(el("div", "tl-cname", tlAnchor(c).event));
    chip.appendChild(el("div", "tl-cyear", tlDateLabel(c)));
    return chip;
  }

  function footer(fx) {
    const foot = el("div", "tl-foot");
    if (S.over) {
      if (S.mode === "sudden") {
        const c = fx.reveal ? fx.reveal.card : null;
        const detail = c ? `${tlAnchor(c).event} — ${tlDateLabel(c)}. ` : "";
        foot.appendChild(el("div", "tl-over", `<b>Partie terminée.</b> ${detail}Cartes bien placées : <b>${S.ok}</b>.`));
      } else {
        foot.appendChild(el("div", "tl-over good",
          `<b>Bravo !</b> ${S.timeline.length} cartes placées, dont <b>${S.errors}</b> à corriger.`));
      }
      const again = el("button", "tl-again", "Rejouer ▸");
      again.onclick = restart;
      const back = el("button", "tl-back", "Changer de réglages");
      back.onclick = open;
      const row = el("div", "tl-overrow");
      row.appendChild(again);
      row.appendChild(back);
      foot.appendChild(row);
    } else if (fx.flash) {
      const f = fx.flash;
      foot.appendChild(el("div", "tl-fb " + (f.correct ? "ok" : "ko"),
        f.correct
          ? `✅ Bien vu — ${tlAnchor(f.card).event} : ${tlDateLabel(f.card)}`
          : `❌ Raté — ${tlAnchor(f.card).event} : ${tlDateLabel(f.card)} (remise au bon endroit)`));
    } else {
      foot.appendChild(el("div", "tl-hint muted", "Clique un « + » pour insérer la carte."));
    }
    return foot;
  }

  return { open };
}
