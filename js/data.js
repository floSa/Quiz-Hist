// Chargement des données de jeu (fetch paresseux, mise en cache).
export const cache = {};

const FILES = {
  roisFrance: "data/rois_france.json",
  presidents: "data/presidents.json",
  empereursRomains: "data/empereurs_romains.json",
  decouvertes: "data/decouvertes.json",
  evenements: "data/evenements.json",
  batailles: "data/batailles.json",
  monuments: "data/monuments.json",
  peinture: "data/peinture.json",
  compositeurs: "data/compositeurs.json",
  ecrivains: "data/ecrivains.json",
};

let loaded = null;

export async function load() {
  if (loaded) return loaded;
  loaded = (async () => {
    await Promise.all(
      Object.entries(FILES).map(async ([key, path]) => {
        cache[key] = await (await fetch(path)).json();
      })
    );
  })();
  return loaded;
}
