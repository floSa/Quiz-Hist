"""Injecte l'ancrage Timeline `tl = { event, y, m? }` dans les cartes « période ».

Timeline exige un ÉVÉNEMENT précisément daté (pas un intervalle). Chaque carte
garde son { year, fin } pour les jeux Dater / Qui régnait, mais reçoit ici un
fait marquant daté, utilisé uniquement par le jeu Timeline (js/timeline_game.js).
Les cartes déjà ponctuelles (batailles, découvertes, événements, peinture) n'en
ont pas besoin : le moteur retombe sur { label, year }.

`m` (mois, 1–12) sert à départager deux cartes de la même année (ex. Deschanel /
Millerand en 1920) et à afficher une date plus fine (« mai 2017 »).

PRINCIPE : l'événement doit être PROPRE au sujet de la carte (ce que montre son
image). Pour une personne → un fait personnel : sacre/avènement, mort/assassinat,
abdication/démission, ou un acte qui lui est propre (le coup d'État de
Louis-Napoléon, la capture de François Ier à Pavie…) — jamais une bataille ou une
loi générale, qui, elle, aurait sa propre carte. Pour un monument →
son inauguration/achèvement ; pour un artiste → son œuvre. Les événements sont en
outre choisis dans l'intervalle du règne (sauf mort post-règne, ex. Louis XVI),
pour que l'ordre Timeline coïncide avec l'ordre des règnes.

Idempotent : ré-exécuter écrase proprement le champ `tl`.
Lancer :  python scripts/build_timeline_events.py
"""

import json
import os

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

# id -> (événement, année, mois|None)
EVENTS = {
    # --- Rois de France (fait PERSONNEL : avènement, sacre, mort, acte propre) - #
    "clovis-i": ("Baptême de Clovis à Reims", 496, None),
    "dagobert-i": ("Avènement de Dagobert Ier", 629, None),
    "pepin-le-bref": ("Sacre de Pépin le Bref", 751, None),
    "charlemagne": ("Avènement de Charlemagne", 768, 10),
    "louis-i-le-pieux": ("Avènement de Louis Ier le Pieux", 814, None),
    "charles-ii-le-chauve": ("Avènement de Charles II le Chauve", 843, None),
    "hugues-capet": ("Sacre de Hugues Capet", 987, None),
    "robert-ii-le-pieux": ("Avènement de Robert II le Pieux", 996, None),
    "henri-i": ("Avènement d'Henri Ier", 1031, None),
    "philippe-i": ("Avènement de Philippe Ier", 1060, None),
    "louis-vi-le-gros": ("Avènement de Louis VI le Gros", 1108, None),
    "louis-vii-le-jeune": ("Avènement de Louis VII le Jeune", 1137, None),
    "philippe-ii-auguste": ("Avènement de Philippe II Auguste", 1180, None),
    "louis-viii-le-lion": ("Avènement de Louis VIII le Lion", 1223, None),
    "louis-ix-saint-louis": ("Avènement de Louis IX (Saint Louis)", 1226, None),
    "philippe-iii-le-hardi": ("Avènement de Philippe III le Hardi", 1270, None),
    "philippe-iv-le-bel": ("Avènement de Philippe IV le Bel", 1285, None),
    "louis-x-le-hutin": ("Avènement de Louis X le Hutin", 1314, None),
    "philippe-v-le-long": ("Avènement de Philippe V le Long", 1316, None),
    "charles-iv-le-bel": ("Avènement de Charles IV le Bel", 1322, None),
    "philippe-vi": ("Avènement de Philippe VI de Valois", 1328, None),
    "jean-ii-le-bon": ("Avènement de Jean II le Bon", 1350, None),
    "charles-v-le-sage": ("Avènement de Charles V le Sage", 1364, None),
    "charles-vi": ("Première crise de folie de Charles VI", 1392, None),
    "charles-vii": ("Sacre de Charles VII à Reims", 1429, 7),
    "louis-xi": ("Avènement de Louis XI", 1461, None),
    "charles-viii": ("Avènement de Charles VIII", 1483, None),
    "louis-xii": ("Avènement de Louis XII", 1498, None),
    "francois-i": ("François Ier fait prisonnier à Pavie", 1525, 2),
    "henri-ii": ("Mort d'Henri II en tournoi", 1559, 7),
    "francois-ii": ("Mort précoce de François II", 1560, 12),
    "charles-ix": ("Mort de Charles IX", 1574, 5),
    "henri-iii": ("Assassinat d'Henri III", 1589, 8),
    "henri-iv": ("Assassinat d'Henri IV par Ravaillac", 1610, 5),
    "louis-xiii": ("Sacre de Louis XIII à Reims", 1610, 10),
    "louis-xiv": ("Début du règne personnel de Louis XIV", 1661, 3),
    "louis-xv": ("Attentat de Damiens contre Louis XV", 1757, 1),
    "louis-xvi": ("Exécution de Louis XVI", 1793, 1),
    "louis-xviii": ("Retour de Louis XVIII (Restauration)", 1814, 5),
    "charles-x": ("Sacre de Charles X à Reims", 1825, 5),
    "louis-philippe-i": ("Louis-Philippe, roi des Français (Trois Glorieuses)", 1830, 8),

    # --- Empereurs romains (fait PERSONNEL) -------------------------------- #
    "auguste": ("Octave devient Auguste, premier empereur", -27, 1),
    "tibere": ("Avènement de Tibère", 14, None),
    "caligula": ("Avènement de Caligula", 37, None),
    "claude": ("Avènement de Claude", 41, None),
    "neron": ("Suicide de Néron", 68, 6),
    "vespasien": ("Avènement de Vespasien", 69, None),
    "titus": ("Avènement de Titus", 79, None),
    "domitien": ("Assassinat de Domitien", 96, 9),
    "trajan": ("Avènement de Trajan", 98, None),
    "hadrien": ("Avènement d'Hadrien", 117, None),
    "marc-aurele": ("Avènement de Marc Aurèle", 161, None),
    "commode": ("Assassinat de Commode", 192, 12),
    "septime-severe": ("Avènement de Septime Sévère", 193, None),
    "diocletien": ("Abdication de Dioclétien", 305, 5),
    "constantin": ("Fondation de Constantinople", 330, 5),
    "theodose": ("Mort de Théodose : partage de l'Empire", 395, 1),

    # --- Monuments (achèvement / inauguration) ----------------------------- #
    "pyramide-kheops": ("Achèvement de la grande pyramide de Khéops", -2560, None),
    "parthenon": ("Achèvement du Parthénon", -432, None),
    "colisee": ("Inauguration du Colisée", 80, None),
    "pantheon-rome": ("Achèvement du Panthéon d'Hadrien", 128, None),
    "sainte-sophie": ("Consécration de Sainte-Sophie", 537, 12),
    "angkor-vat": ("Achèvement d'Angkor Vat", 1150, None),
    "notre-dame": ("Achèvement de Notre-Dame de Paris", 1345, None),
    "chambord": ("François Ier lance la construction de Chambord", 1519, None),
    "taj-mahal": ("Achèvement du Taj Mahal", 1653, None),
    "versailles": ("La cour s'installe à Versailles", 1682, 5),
    "statue-liberte": ("Inauguration de la statue de la Liberté", 1886, 10),
    "tour-eiffel": ("Inauguration de la tour Eiffel", 1889, 3),
    "empire-state": ("Inauguration de l'Empire State Building", 1931, 5),
    "golden-gate": ("Inauguration du Golden Gate Bridge", 1937, 5),
    "sydney": ("Inauguration de l'Opéra de Sydney", 1973, 10),
    "burj-khalifa": ("Inauguration du Burj Khalifa", 2010, 1),

    # --- Compositeurs (œuvre / fait marquant) ------------------------------ #
    "vivaldi": ("Vivaldi publie Les Quatre Saisons", 1725, None),
    "bach": ("Bach devient Cantor à Leipzig", 1723, None),
    "haendel": ("Haendel crée Le Messie", 1742, 4),
    "mozart": ("Création des Noces de Figaro", 1786, 5),
    "beethoven": ("Création de la 9e symphonie de Beethoven", 1824, 5),
    "schubert": ("Schubert compose la Symphonie inachevée", 1822, None),
    "chopin": ("Chopin s'installe à Paris", 1831, None),
    "liszt": ("Liszt, maître de chapelle à Weimar", 1848, None),
    "verdi": ("Création de La Traviata", 1853, 3),
    "wagner": ("Premier festival de Bayreuth", 1876, 8),
    "brahms": ("Création de la 1re symphonie de Brahms", 1876, 11),
    "tchaikovski": ("Création du Lac des cygnes", 1877, 3),
    "debussy": ("Création du Prélude à l'après-midi d'un faune (Debussy)", 1894, 12),
    "ravel": ("Création du Boléro de Ravel", 1928, 11),
    "stravinsky": ("Création du Sacre du printemps (scandale)", 1913, 5),

    # --- Écrivains (œuvre majeure) ----------------------------------------- #
    "cervantes": ("Cervantès publie Don Quichotte", 1605, None),
    "shakespeare": ("Construction du théâtre du Globe", 1599, None),
    "moliere": ("Molière meurt en scène (Le Malade imaginaire)", 1673, 2),
    "racine": ("Racine crée Phèdre", 1677, None),
    "voltaire": ("Voltaire publie Candide", 1759, None),
    "rousseau": ("Rousseau publie Du contrat social", 1762, None),
    "goethe": ("Goethe publie Werther", 1774, None),
    "balzac": ("Balzac publie Le Père Goriot", 1835, None),
    "hugo": ("Hugo publie Les Misérables", 1862, None),
    "baudelaire": ("Baudelaire publie Les Fleurs du mal", 1857, None),
    "dostoievski": ("Dostoïevski publie Crime et Châtiment", 1866, None),
    "tolstoi": ("Tolstoï achève Guerre et Paix", 1869, None),
    "zola": ("Zola publie « J'accuse…! »", 1898, 1),
    "proust": ("Proust publie Du côté de chez Swann", 1913, 11),
    "camus": ("Camus publie L'Étranger", 1942, None),

    # --- Présidents de la République (fait PERSONNEL : élection, mort, acte) - #
    "louis-napoleon": ("Coup d'État du 2 décembre", 1851, 12),
    "thiers": ("Thiers, premier président de la IIIe République", 1871, 8),
    "mac-mahon": ("Mac-Mahon renvoie son gouvernement républicain (crise du 16 mai)", 1877, 5),
    "grevy": ("Démission de Grévy (scandale des décorations)", 1887, 12),
    "sadi-carnot": ("Assassinat de Sadi Carnot", 1894, 6),
    "casimir-perier": ("Démission surprise de Casimir-Perier", 1895, 1),
    "felix-faure": ("Mort de Félix Faure à l'Élysée", 1899, 2),
    "loubet": ("Émile Loubet gracie le capitaine Dreyfus", 1899, 9),
    "fallieres": ("Investiture d'Armand Fallières", 1906, 2),
    "poincare": ("Poincaré appelle à l'Union sacrée", 1914, 8),
    "deschanel": ("Paul Deschanel tombe d'un train", 1920, 5),
    "millerand": ("Investiture d'Alexandre Millerand", 1920, 9),
    "doumergue": ("Investiture de Gaston Doumergue", 1924, 6),
    "doumer": ("Assassinat de Paul Doumer", 1932, 5),
    "lebrun": ("Albert Lebrun cède les pleins pouvoirs à Pétain", 1940, 7),
    "auriol": ("Vincent Auriol, premier président de la IVe République", 1947, 1),
    "coty": ("René Coty rappelle de Gaulle au pouvoir", 1958, 5),
    "de-gaulle": ("Démission du général de Gaulle", 1969, 4),
    "pompidou": ("Mort de Georges Pompidou à l'Élysée", 1974, 4),
    "giscard": ("Élection de Valéry Giscard d'Estaing", 1974, 5),
    "mitterrand": ("Élection de François Mitterrand (1re alternance)", 1981, 5),
    "chirac": ("Élection de Jacques Chirac", 1995, 5),
    "sarkozy": ("Élection de Nicolas Sarkozy", 2007, 5),
    "hollande": ("Élection de François Hollande", 2012, 5),
    "macron": ("Début du premier mandat d'Emmanuel Macron", 2017, 5),
}

FILES = [
    "data/rois_france.json",
    "data/empereurs_romains.json",
    "data/monuments.json",
    "data/compositeurs.json",
    "data/ecrivains.json",
    "data/presidents.json",
]


def main():
    seen = set()
    for rel in FILES:
        path = os.path.join(ROOT, rel)
        with open(path, encoding="utf-8") as f:
            cards = json.load(f)
        missing = []
        for c in cards:
            ev = EVENTS.get(c["id"])
            if ev is None:
                missing.append(c["id"])
                continue
            seen.add(c["id"])
            event, y, m = ev
            tl = {"event": event, "y": y}
            if m is not None:
                tl["m"] = m
            c["tl"] = tl
        with open(path, "w", encoding="utf-8") as f:
            json.dump(cards, f, ensure_ascii=False, indent=2)
            f.write("\n")
        tag = f"{len(cards) - len(missing)}/{len(cards)}"
        print(f"  {rel:34} {tag} ancrés" + (f"  · SANS tl : {missing}" if missing else ""))

    extra = [k for k in EVENTS if k not in seen]
    if extra:
        print(f"\n⚠ {len(extra)} id(s) dans EVENTS jamais rencontré(s) : {extra}")
    # Vérifie qu'aucune collision (année, mois) ne subsiste dans une même thématique.
    print("\nCollisions (année,mois) par thématique :")
    for rel in FILES:
        cards = json.load(open(os.path.join(ROOT, rel), encoding="utf-8"))
        keys = {}
        for c in cards:
            tl = c.get("tl")
            if not tl:
                continue
            k = (tl["y"], tl.get("m"))
            keys.setdefault(k, []).append(c["id"])
        dups = {k: v for k, v in keys.items() if len(v) > 1}
        print(f"  {rel:34} {'aucune' if not dups else dups}")


if __name__ == "__main__":
    main()
