"""Télécharge une image d'illustration pour chaque carte d'un paquet de données,
depuis Wikimedia Commons via l'API `pageimages` de Wikipédia FR.

Chaque carte doit porter un champ `wp` (titre de l'article Wikipédia FR).
Les images vont dans data/images/<nom_du_fichier>/<id>.jpg et le champ `img`
(chemin relatif) est ajouté à la carte. Idempotent (saute l'existant) et
courtois envers Wikimedia (backoff sur 429).

Images sous licences libres variées (voir chaque fichier sur Commons).

Lancer :  uv run --no-project --with pillow python scripts/build_images.py [fichier.json ...]
          (par défaut : découvertes, événements, monuments)
"""

import json
import os
import sys
import time
import urllib.parse
import urllib.request
from io import BytesIO

from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
UA = {"User-Agent": "quiz-histo/0.1"}
THUMB = 960  # puis réduit à 800 px : net même en grand écran
DEFAULTS = ["data/decouvertes.json", "data/evenements.json", "data/monuments.json"]


def fetch_thumbnails(titles):
    """Retourne {titre_demandé: url_vignette} (gère redirections et lots)."""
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


def download(src, dest, tries=5):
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


def process(datafile):
    path = os.path.join(ROOT, datafile)
    with open(path, encoding="utf-8") as f:
        cards = json.load(f)
    stem = os.path.splitext(os.path.basename(datafile))[0]
    outdir = os.path.join(ROOT, "data", "images", stem)
    os.makedirs(outdir, exist_ok=True)

    titles = [c["wp"] for c in cards if c.get("wp")]
    thumbs = fetch_thumbnails(titles)

    missing = []
    print(f"\n=== {datafile} ===")
    for c in cards:
        title = c.get("wp")
        src = thumbs.get(title) if title else None
        if not src:
            missing.append((c["id"], title))
            continue
        dest = os.path.join(outdir, c["id"] + ".jpg")
        c["img"] = f"data/images/{stem}/{c['id']}.jpg"
        if os.path.exists(dest) and os.path.getsize(dest) > 0:
            print(f"  skip {c['label']:42} (déjà là)")
            continue
        download(src, dest)
        print(f"  ok  {c['label']:42} <- {title}")
        time.sleep(1.0)

    with open(path, "w", encoding="utf-8") as f:
        json.dump(cards, f, ensure_ascii=False, indent=2)
        f.write("\n")

    print(f"{len(cards) - len(missing)}/{len(cards)} images.")
    for mid, title in missing:
        print(f"  MANQUANT : {mid} (titre : {title})")
    return missing


def main():
    files = sys.argv[1:] or DEFAULTS
    total_missing = []
    for datafile in files:
        total_missing += process(datafile)
    if total_missing:
        print(f"\n{len(total_missing)} image(s) manquante(s) — corriger les champs `wp`.")


if __name__ == "__main__":
    main()
