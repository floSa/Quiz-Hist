// Page "Apprendre" (tableaux de référence).
import * as data from "./data.js";

export async function render(container) {
  container.innerHTML = `<h1>📚 Apprendre</h1><p class="muted">⏳ Chargement…</p>`;
  await data.load();
  const rois = data.cache.roisFrance || [];

  const rows = rois
    .map((r) => {
      const portrait = r.img
        ? `<img class="l-portrait" src="${r.img}" alt="${r.label}" loading="lazy">`
        : "";
      return `<tr><td>${portrait}</td><td class="l-name">${r.label}</td><td>${r.dynastie}</td><td>${r.debut}</td><td>${r.fin}</td></tr>`;
    })
    .join("");

  container.innerHTML = `
    <h1>📚 Apprendre</h1>
    <p class="muted">Les rois de France, dans l'ordre chronologique.</p>
    <div class="l-content">
      <table class="l-table">
        <thead><tr><th></th><th>Roi</th><th>Dynastie</th><th>Début</th><th>Fin</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}
