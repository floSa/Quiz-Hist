// Formatage d'une année pour l'affichage (gère les dates avant notre ère).
export function formatYear(y) {
  return y < 0 ? `${-y} av. J.-C.` : `${y}`;
}

// Élision du « de » final devant une voyelle ou un h muet : « de Henri » →
// « d'Henri », « de Émile Loubet » → « d'Émile Loubet ». Les h aspirés du
// corpus (Haendel, Hugo, Hugues…) gardent « de ».
const H_ASPIRE = /^(Haendel|Hugo|Hugues|Hastings)/;

// Retourne le connecteur à placer AVANT le nom (le nom peut être balisé <b>) :
// « du règne » + « Henri IV » → « du règne d'~ », + « Louis XIV » → « du règne de ~ ».
export function elide(noun, label) {
  if (!/\bde$/.test(noun)) return `${noun} `;
  const vowel = /^[aàâeéèêëiîïoôuùûüyAÀÂEÉÈÊËIÎÏOÔUÙÛÜY]/.test(label);
  const hMuet = /^[hH]/.test(label) && !H_ASPIRE.test(label);
  return vowel || hMuet ? `${noun.slice(0, -2)}d'` : `${noun} `;
}

// Libellé d'une période { year, fin? } — une année seule, ou un intervalle.
export function periodLabel(card) {
  return card.fin && card.fin !== card.year
    ? `${formatYear(card.year)} – ${formatYear(card.fin)}`
    : formatYear(card.year);
}
