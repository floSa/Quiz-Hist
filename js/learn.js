// Page "Apprendre" (tableaux de référence) : une section repliable par
// catégorie, chacune listant ses cartes (image, nom, dates, info) dans l'ordre
// chronologique.
import * as data from "./data.js";
import * as games from "./games.js";
import { periodLabel } from "./format.js";

export async function render(container) {
  container.innerHTML = `<h1>📚 Apprendre</h1><p class="muted">⏳ Chargement…</p>`;
  await data.load();

  const sections = games.CATEGORIES.map((cat, i) => {
    const hasInfo = cat.cards.some((c) => cat.info && c[cat.info]);
    const head = `<tr><th></th><th>Nom</th>${hasInfo ? "<th>Dynastie</th>" : ""}<th>Dates</th></tr>`;
    const rows = cat.cards
      .map((c) => {
        const img = c.img ? `<img class="l-portrait" src="${c.img}" alt="${c.label}" loading="lazy">` : "";
        const info = hasInfo ? `<td>${(cat.info && c[cat.info]) || ""}</td>` : "";
        return `<tr><td>${img}</td><td class="l-name">${c.label}</td>${info}<td>${periodLabel(c)}</td></tr>`;
      })
      .join("");
    return `<details class="l-group" ${i === 0 ? "open" : ""}>
      <summary>${cat.title}<span class="l-count">${cat.cards.length}</span></summary>
      <div class="l-content"><table class="l-table"><thead>${head}</thead><tbody>${rows}</tbody></table></div>
    </details>`;
  }).join("");

  container.innerHTML = `
    <h1>📚 Apprendre</h1>
    <p class="muted">Toutes les cartes des jeux, par thème et dans l'ordre chronologique.</p>
    ${sections}`;
}
