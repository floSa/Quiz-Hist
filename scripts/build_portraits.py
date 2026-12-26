"""Télécharge un portrait (ou pièce/sceau à défaut) pour chaque roi de France,
depuis Wikimedia Commons via l'API MediaWiki `pageimages` de Wikipédia FR.

- Écrit les vignettes dans data/portraits/<id>.jpg et ajoute le champ `img`
  (chemin relatif) à data/rois_france.json.
- Les images proviennent de Wikimedia Commons (licences libres variées, voir
  chaque fichier sur Commons). Attribution : voir README.

Lancer :  uv run --no-project --with pillow python scripts/build_portraits.py
"""

import json
import os
import time
import urllib.parse
import urllib.request
from io import BytesIO

from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
DATA = os.path.join(ROOT, "data", "rois_france.json")
OUTDIR = os.path.join(ROOT, "data", "portraits")
UA = {"User-Agent": "quiz-histo/0.1"}
THUMB = 960  # puis réduit à 800 px : net même en grand écran

# id du roi -> titre de l'article Wikipédia FR (avec désambiguïsation au besoin).
TITLES = {
    "clovis-i": "Clovis Ier",
    "dagobert-i": "Dagobert Ier",
    "pepin-le-bref": "Pépin le Bref",
    "charlemagne": "Charlemagne",
    "louis-i-le-pieux": "Louis Ier le Pieux",
    "charles-ii-le-chauve": "Charles II le Chauve",
    "hugues-capet": "Hugues Capet",
    "robert-ii-le-pieux": "Robert II le Pieux",
    "henri-i": "Henri Ier (roi de France)",
    "philippe-i": "Philippe Ier (roi de France)",
    "louis-vi-le-gros": "Louis VI le Gros",
    "louis-vii-le-jeune": "Louis VII le Jeune",
    "philippe-ii-auguste": "Philippe II Auguste",
    "louis-viii-le-lion": "Louis VIII le Lion",
    "louis-ix-saint-louis": "Louis IX",
    "philippe-iii-le-hardi": "Philippe III le Hardi",
    "philippe-iv-le-bel": "Philippe IV le Bel",
    "louis-x-le-hutin": "Louis X le Hutin",
    "philippe-v-le-long": "Philippe V le Long",
    "charles-iv-le-bel": "Charles IV le Bel",
    "philippe-vi": "Philippe VI de Valois",
    "jean-ii-le-bon": "Jean II le Bon",
    "charles-v-le-sage": "Charles V le Sage",
    "charles-vi": "Charles VI (roi de France)",
    "charles-vii": "Charles VII (roi de France)",
    "louis-xi": "Louis XI",
    "charles-viii": "Charles VIII (roi de France)",
    "louis-xii": "Louis XII",
    "francois-i": "François Ier (roi de France)",
    "henri-ii": "Henri II (roi de France)",
    "francois-ii": "François II (roi de France)",
    "charles-ix": "Charles IX (roi de France)",
    "henri-iii": "Henri III (roi de France)",
    "henri-iv": "Henri IV (roi de France)",
    "louis-xiii": "Louis XIII",
    "louis-xiv": "Louis XIV",
    "louis-xv": "Louis XV",
    "louis-xvi": "Louis XVI",
    "louis-xviii": "Louis XVIII",
    "charles-x": "Charles X",
    "louis-philippe-i": "Louis-Philippe Ier",
}


def download(src, dest, tries=5):
    """Télécharge `src` vers `dest`, avec backoff sur 429 (rate limit)."""
    for attempt in range(tries):
        try:
            req = urllib.request.Request(src, headers=UA)
            with urllib.request.urlopen(req, timeout=60) as resp:
                img = Image.open(BytesIO(resp.read())).convert("RGBA")
            page = Image.new("RGBA", img.size, "white")
            page.alpha_composite(img)  # schémas transparents : fond blanc
            page.thumbnail((800, 800))
            page.convert("RGB").save(dest, "JPEG", quality=80, optimize=True)
            return
        except urllib.error.HTTPError as e:
            if e.code == 429 and attempt < tries - 1:
                wait = 5 * (attempt + 1)
                print(f"       429 — pause {wait}s puis reprise…")
                time.sleep(wait)
            else:
                raise


def fetch_thumbnails(titles):
    """Retourne {titre_demandé: url_vignette}. Gère les redirections et les
    lots (l'API accepte jusqu'à 50 titres)."""
    out = {}
    for i in range(0, len(titles), 40):
        batch = titles[i : i + 40]
        url = "https://fr.wikipedia.org/w/api.php?" + urllib.parse.urlencode(
            {
                "action": "query",
                "titles": "|".join(batch),
                "prop": "pageimages",
                "piprop": "thumbnail",
                "pithumbsize": str(THUMB),
                "redirects": "1",
                "format": "json",
            }
        )
        req = urllib.request.Request(url, headers=UA)
        with urllib.request.urlopen(req, timeout=60) as r:
            data = json.load(r)
        query = data["query"]
        # reconstruit la chaîne redirections/normalisations -> titre demandé
        alias = {}
        for kind in ("normalized", "redirects"):
            for m in query.get(kind, []):
                alias[m["to"]] = alias.get(m["from"], m["from"])
        for p in query["pages"].values():
            final = p["title"]
            requested = alias.get(final, final)
            src = p.get("thumbnail", {}).get("source")
            if src:
                out[requested] = src
        time.sleep(0.3)
    return out


def main():
    with open(DATA, encoding="utf-8") as f:
        rois = json.load(f)
    os.makedirs(OUTDIR, exist_ok=True)

    titles = [TITLES[r["id"]] for r in rois]
    thumbs = fetch_thumbnails(titles)

    missing = []
    for r in rois:
        title = TITLES[r["id"]]
        src = thumbs.get(title)
        if not src:
            missing.append((r["id"], title))
            continue
        dest = os.path.join(OUTDIR, r["id"] + ".jpg")
        r["img"] = f"data/portraits/{r['id']}.jpg"
        if os.path.exists(dest) and os.path.getsize(dest) > 0:
            print(f"  skip {r['label']:28} (déjà téléchargé)")
            continue
        download(src, dest)
        print(f"  ok  {r['label']:28} <- {title}")
        time.sleep(1.0)  # courtois envers Wikimedia

    with open(DATA, "w", encoding="utf-8") as f:
        json.dump(rois, f, ensure_ascii=False, indent=2)
        f.write("\n")

    print(f"\n{len(rois) - len(missing)}/{len(rois)} portraits récupérés.")
    if missing:
        print("MANQUANTS (à corriger dans TITLES) :")
        for mid, title in missing:
            print(f"  - {mid}  (titre essayé : {title})")


if __name__ == "__main__":
    main()
