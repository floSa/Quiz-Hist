// Chargement des données de jeu (fetch paresseux, mise en cache).
export const cache = {};

let loaded = null;

export async function load() {
  if (loaded) return loaded;
  loaded = (async () => {
    cache.roisFrance = await (await fetch("data/rois_france.json")).json();
  })();
  return loaded;
}
