// Orchestrateur : navigation, cycle de jeu (QCM), tableau de bord.
// Générique — ne connaît aucun jeu en particulier (voir js/games.js).
import * as store from "./store.js";
import * as games from "./games.js";
import * as learn from "./learn.js";
import * as settings from "./settings.js";
import * as timelineGame from "./timeline_game.js";

let state = store.load();
let gameKey = null;
let timeline = null; // contrôleur du jeu Timeline interactif (créé à l'init)
const recent = {};
const session = {};
let currentQ = null;
let answered = false;
let advanceTimer = null; // enchaînement auto vers la question suivante
const ADVANCE_OK = 850; // ms affichés quand c'est bon
const ADVANCE_KO = 2100; // ms quand c'est raté (le temps de lire la bonne réponse)

const $ = (id) => document.getElementById(id);

// Sur téléphone, le menu s'ouvre par-dessus le jeu et se referme dès qu'on choisit.
function menu(open) {
  document.body.classList.toggle("menu-ouvert", open);
  $("menu-btn").setAttribute("aria-expanded", String(open));
}
$("menu-btn").onclick = () => menu(!document.body.classList.contains("menu-ouvert"));
$("menu-fond").onclick = () => menu(false);
$("nav").addEventListener("click", (e) => e.target.closest(".nav-item") && menu(false));
function topbar(title) {
  $("top-title").textContent = title;
  $("top-score").textContent = "";
}

async function init() {
  await games.ready();
  gameKey = games.GAMES[0]?.key || null;
  timeline = timelineGame.create($("timeline"), {
    onScore: (skill, item, correct) => store.record(state, skill, item, correct),
  });
  buildSidebar();
  selectTimeline(); // le jeu Timeline est l'écran d'accueil
}

// --------------------------------------------------------------------------- //
function buildSidebar() {
  const nav = $("nav");
  nav.innerHTML = "";

  const tl = document.createElement("button");
  tl.className = "nav-item nav-timeline";
  tl.dataset.view = "timeline";
  tl.innerHTML = `<span class="nav-title">🎴 Timeline</span><span class="nav-sub">Place les cartes sur la frise</span>`;
  tl.onclick = selectTimeline;
  nav.appendChild(tl);

  games.GAMES.forEach((g) => {
    const b = document.createElement("button");
    b.className = "nav-item";
    b.dataset.game = g.key;
    b.innerHTML = `<span class="nav-title">${g.title}</span>${g.sub ? `<span class="nav-sub">${g.sub}</span>` : ""}`;
    b.onclick = () => selectGame(g.key);
    nav.appendChild(b);
  });
  const lrn = document.createElement("button");
  lrn.className = "nav-item nav-dash";
  lrn.innerHTML = `<span class="nav-title">📚 Apprendre</span><span class="nav-sub">Tableaux de référence</span>`;
  lrn.onclick = selectLearn;
  nav.appendChild(lrn);

  const dash = document.createElement("button");
  dash.className = "nav-item";
  dash.innerHTML = `<span class="nav-title">📊 Tableau de bord</span>`;
  dash.onclick = selectDashboard;
  nav.appendChild(dash);

  const dl = $("difficulty-list");
  dl.innerHTML = "";
  settings.DIFFICULTY_LEVELS.forEach((d) => {
    const b = document.createElement("button");
    b.className = "diff-btn" + (settings.difficulty() === d.key ? " active" : "");
    b.textContent = d.label;
    b.onclick = () => {
      settings.setDifficulty(d.key);
      dl.querySelectorAll(".diff-btn").forEach((x) => x.classList.toggle("active", x === b));
      if (gameKey && $("game") && !$("game").hidden) newRound(); // nouvelle manche avec la nouvelle difficulté
    };
    dl.appendChild(b);
  });

  $("reset").onclick = () => {
    if (confirm("Effacer toute ta progression ?")) {
      store.reset();
      state = store.load();
      selectTimeline();
    }
  };
}

// --------------------------------------------------------------------------- //
function selectTimeline() {
  topbar("🎴 Timeline");
  clearTimeout(advanceTimer);
  $("game").hidden = true;
  $("dashboard").hidden = true;
  $("learn").hidden = true;
  $("timeline").hidden = false;
  document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.view === "timeline"));
  timeline.open();
}

function selectGame(key) {
  clearTimeout(advanceTimer);
  gameKey = key;
  $("timeline").hidden = true;
  $("dashboard").hidden = true;
  $("learn").hidden = true;
  $("game").hidden = false;
  document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.game === key));
  const g = games.GAMES.find((x) => x.key === key);
  $("g-title").textContent = g.title;
  $("g-sub").textContent = g.sub || "";
  topbar(g.title);
  buildThemeBar(g);
  newRound();
}

// Chips de thématiques du jeu courant : « multi » (Dater — au moins une cochée)
// ou « single » (Qui régnait — une seule à la fois). La sélection est persistée.
function buildThemeBar(g) {
  const bar = $("g-themes");
  bar.innerHTML = "";
  bar.hidden = !g.themes;
  if (!g.themes) return;

  const multi = g.themeMode === "multi";
  const sel = new Set(g.selection());
  const apply = () => {
    g.setSelection([...sel]);
    settings.setSelection(g.key, [...sel]);
    bar.querySelectorAll("[data-theme]").forEach((x) => x.classList.toggle("active", sel.has(x.dataset.theme)));
    if (allBtn) allBtn.classList.toggle("active", sel.size === g.themes.length);
    newRound();
  };

  let allBtn = null;
  if (multi) {
    allBtn = document.createElement("button");
    allBtn.className = "l-chip tl-theme-all" + (sel.size === g.themes.length ? " active" : "");
    allBtn.textContent = "🌍 Toutes";
    allBtn.onclick = () => {
      const turnOn = sel.size < g.themes.length;
      sel.clear();
      if (turnOn) g.themes.forEach((t) => sel.add(t.key));
      else sel.add(g.themes[0].key); // au moins une thématique reste cochée
      apply();
    };
    bar.appendChild(allBtn);
  }

  g.themes.forEach((t) => {
    const b = document.createElement("button");
    b.className = "l-chip" + (sel.has(t.key) ? " active" : "");
    b.dataset.theme = t.key;
    b.textContent = `${t.emoji} ${t.name}`;
    b.onclick = () => {
      if (!multi) { sel.clear(); sel.add(t.key); }
      else if (sel.has(t.key)) { if (sel.size > 1) sel.delete(t.key); } // jamais zéro
      else sel.add(t.key);
      apply();
    };
    bar.appendChild(b);
  });
}

const recentOf = () => (recent[gameKey] = recent[gameKey] || []);
const sessionOf = () => (session[gameKey] = session[gameKey] || { asked: 0, ok: 0, streak: 0, best: 0 });

function newRound() {
  clearTimeout(advanceTimer);
  const g = games.GAMES.find((x) => x.key === gameKey);
  currentQ = g.build(state, recentOf());
  answered = false;
  renderStimulus(currentQ);
  renderOptions(currentQ);
  $("feedback").innerHTML = "";
  renderSession();
}

// --------------------------------------------------------------------------- //
function renderStimulus(q) {
  $("prompt").innerHTML = q.prompt || "";
  const stim = $("stim");
  const kind = (q.stimulus && q.stimulus.kind) || "text";
  stim.innerHTML = "";
  // Image : à CÔTÉ des réponses (et non au milieu, ce qui repoussait le QCM hors
  // de l'écran) ; année : en gros, c'est elle le vrai stimulus.
  $("qbody").className = "qbody" + (kind === "image" ? " with-image" : "");
  if (kind === "image") {
    const img = document.createElement("img");
    img.className = "stim-image";
    img.src = q.stimulus.value;
    stim.appendChild(img);
  } else if (kind === "year") {
    const y = document.createElement("div");
    y.className = "stim-year";
    y.textContent = q.stimulus.value;
    stim.appendChild(y);
  }
}

function renderOptions(q) {
  const box = $("options");
  box.innerHTML = "";
  const withPhoto = q.options.some((o) => o.img);
  box.className = "options" + (withPhoto ? " with-photo" : "");
  q.options.forEach((o) => {
    const b = document.createElement("button");
    b.className = "opt" + (o.img ? " opt-photo" : "");
    b.dataset.id = o.id;
    if (o.img) {
      const im = document.createElement("img");
      im.className = "opt-thumb";
      im.src = o.img;
      im.alt = "";
      b.appendChild(im);
      const span = document.createElement("span");
      span.textContent = o.label;
      b.appendChild(span);
    } else {
      b.textContent = o.label;
    }
    b.onclick = () => answer(o.id);
    box.appendChild(b);
  });
}

function answer(chosenId) {
  if (answered) return;
  const correct = chosenId === currentQ.correct;
  grade(correct);
  markOptions(chosenId);
  showFeedback(correct);
}

function grade(correct) {
  answered = true;
  store.record(state, currentQ.skill, currentQ.item, correct);
  const g = games.GAMES.find((x) => x.key === gameKey);
  if (g && g.onAnswered) g.onAnswered(currentQ, correct);
  const r = recentOf();
  r.push(currentQ.item);
  if (r.length > 8) r.splice(0, r.length - 8);
  const s = sessionOf();
  s.asked++;
  if (correct) {
    s.ok++;
    s.streak++;
    if (s.streak > s.best) s.best = s.streak;
  } else {
    s.streak = 0;
  }
  renderSession();
}

function markOptions(chosenId) {
  document.querySelectorAll("#options [data-id]").forEach((b) => {
    b.disabled = true;
    if (b.dataset.id === currentQ.correct) b.classList.add("good");
    else if (b.dataset.id === chosenId) b.classList.add("bad");
  });
}

function labelFor(id) {
  if (currentQ.correctLabel && id === currentQ.correct) return currentQ.correctLabel;
  const o = (currentQ.options || []).find((o) => o.id === id);
  return o ? o.label : id;
}

function showFeedback(correct) {
  const fb = $("feedback");
  const badge = correct
    ? `<span class="badge ok">✅ Bravo !</span>`
    : `<span class="badge ko">❌ Raté — <b>${labelFor(currentQ.correct)}</b></span>`;
  const pct = Math.round((store.getItem(state, currentQ.skill, currentQ.item).m || 0) * 100);
  const skillName = games.SKILLS[currentQ.skill] || currentQ.skill;
  let sub = `Maîtrise « ${skillName} » : ${pct} %`;
  if (currentQ.explain) sub += ` · ${currentQ.explain}`;

  fb.innerHTML = `<div class="fb-row">${badge}</div><div class="fb-sub">${sub}</div>`;
  fb.onclick = newRound; // un clic passe plus vite
  clearTimeout(advanceTimer);
  advanceTimer = setTimeout(newRound, correct ? ADVANCE_OK : ADVANCE_KO);
}

function renderSession() {
  const s = sessionOf();
  $("top-score").textContent = s.asked ? `✅ ${s.ok}/${s.asked}${s.streak >= 3 ? ` · 🔥 ${s.streak}` : ""}` : "";
  if (!s.asked) { $("session").textContent = ""; return; }
  let txt = `${s.ok}/${s.asked} bonnes réponses`;
  if (s.streak >= 3) txt += ` · 🔥 série : ${s.streak}`;
  if (s.best >= 5) txt += ` · record : ${s.best}`;
  $("session").textContent = txt;
}

// --------------------------------------------------------------------------- //
async function selectLearn() {
  topbar("📚 Apprendre");
  clearTimeout(advanceTimer);
  $("game").hidden = true;
  $("timeline").hidden = true;
  $("dashboard").hidden = true;
  document.querySelectorAll(".nav-item").forEach((b) => b.classList.remove("active"));
  const lrn = $("learn");
  lrn.hidden = false;
  await learn.render(lrn);
}

function selectDashboard() {
  topbar("📊 Tableau de bord");
  clearTimeout(advanceTimer);
  $("game").hidden = true;
  $("timeline").hidden = true;
  $("learn").hidden = true;
  $("dashboard").hidden = false;
  document.querySelectorAll(".nav-item").forEach((b) => b.classList.remove("active"));

  const skills = Object.keys(games.SKILLS);
  const now = Date.now() / 1000;
  const allItems = Object.values(state.items);
  const total = allItems.length;
  const overall = total ? allItems.reduce((a, it) => a + (it.m || 0), 0) / total : 0;
  const learned = allItems.filter((it) => (it.m || 0) >= 0.8).length;
  const inProgress = allItems.filter((it) => (it.m || 0) > 0 && (it.m || 0) < 0.8).length;
  const due = allItems.filter((it) => it.seen && now >= it.due).length;

  const bar = (label, frac) =>
    `<div class="row"><span>${label}</span><b>${Math.round(frac * 100)} %</b></div>
     <div class="track"><div class="fill" style="width:${Math.round(frac * 100)}%"></div></div>`;

  const itemsOfSkill = (skill) =>
    Object.keys(state.items)
      .filter((k) => k.startsWith(skill + ":"))
      .map((k) => ({ id: k.slice(skill.length + 1), m: state.items[k].m || 0 }));

  const skillBars = skills.map((s) => {
    const items = itemsOfSkill(s);
    const mean = items.length ? items.reduce((a, it) => a + it.m, 0) / items.length : 0;
    return bar(games.SKILLS[s], mean);
  }).join("");

  const detail = skills.map((s) => {
    const rows = itemsOfSkill(s).sort((a, b) => a.m - b.m);
    if (!rows.length) return "";
    const learnedN = rows.filter((r) => r.m >= 0.8).length;
    const chips = rows.map((r) => {
      const cls = r.m >= 0.8 ? "good" : r.m > 0.4 ? "mid" : "low";
      const label = games.ITEMS[r.id] || r.id;
      return `<span class="chip ${cls}">${label} · ${Math.round(r.m * 100)} %</span>`;
    }).join("");
    return `<details><summary>${games.SKILLS[s]} — ${learnedN}/${rows.length} acquis</summary><div class="chips">${chips}</div></details>`;
  }).join("");

  $("dashboard").innerHTML = `
    <h1>📊 Tableau de bord</h1>
    <p class="muted">Ton niveau mesure tes connaissances réelles — pas le score d'un quiz. Les questions ratées reviennent plus souvent.</p>
    <div class="metrics">
      <div class="metric"><div class="big">${Math.round(overall * 100)} %</div><div>Niveau global</div></div>
      <div class="metric"><div class="big">${learned} / ${total}</div><div>Connaissances acquises</div></div>
      <div class="metric"><div class="big">${inProgress}</div><div>En cours</div></div>
      <div class="metric"><div class="big">${due}</div><div>À revoir</div></div>
    </div>
    ${skills.length ? `<div class="cols"><div><h3>Par compétence</h3>${skillBars}</div></div>` : `<p class="muted">Aucun jeu pour l'instant — reviens ici une fois les premiers jeux ajoutés.</p>`}
    ${detail ? `<h3 style="margin-top:22px">Détail par connaissance</h3>
    <p class="muted">Ta maîtrise pour chaque item déjà rencontré (du plus faible au plus sûr).</p>
    <div class="detail">${detail}</div>` : ""}`;
}

document.addEventListener("keydown", (e) => {
  if (!gameKey || $("game").hidden) return;
  if (e.key === "Enter" && answered) newRound();
  else if (/^[1-9]$/.test(e.key) && !answered) {
    const btns = [...document.querySelectorAll("#options [data-id]")];
    const i = parseInt(e.key, 10) - 1;
    if (btns[i]) btns[i].click();
  }
});

init();
