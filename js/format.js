// Formatage d'une année pour l'affichage (gère les dates avant notre ère).
export function formatYear(y) {
  return y < 0 ? `${-y} av. J.-C.` : `${y}`;
}

// Libellé d'une période { year, fin? } — une année seule, ou un intervalle.
export function periodLabel(card) {
  return card.fin && card.fin !== card.year
    ? `${formatYear(card.year)} – ${formatYear(card.fin)}`
    : formatYear(card.year);
}
