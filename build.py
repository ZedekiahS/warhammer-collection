"""Build a standalone archive from the demo or a trusted, local data directory."""
import argparse
import base64
import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SOURCES = {
    "org": "orgplus6", "units3": "cards6", "weapons": "weapons6",
    "armours": "armoury6", "factions": "factions4", "traits3": "traits3",
    "lab": "labels4", "commonRules": "rules6",
}
OUTPUT = ROOT / "dist" / "index.html"


def read(path):
    return path.read_text(encoding="utf-8-sig")


def local_data(folder):
    data = {key: json.loads(read(folder / f"{stem}.json"))
            for key, stem in SOURCES.items()}
    # The application uses numeric media keys for the cover and legion plates.
    ids = {264, 277, 143, 166, 185, 207, 235, 251, 267, 283, 294, *range(901, 910)}
    for unit in data["units3"]:
        ids.update(unit["pics"])
    assets = []
    for n in sorted(ids):
        if type(n) is not int or n < 0:
            raise ValueError("Media keys must be non-negative integers")
        payload = base64.b64encode((folder / "media" / f"{n}.webp").read_bytes()).decode()
        assets.append(f'<script type="application/octet-stream" id="im{n}">{payload}</script>')
    lines = ["const isDemo=false"]
    for key, value in data.items():
        text = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
        lines.append(f"const {key}=" + text.replace("<", "\\u003c"))
    return "\n".join(assets), ";\n".join(lines)


def build(folder=None, portal=None):
    page = read(ROOT / "index.html")
    if folder:
        media, data = local_data(folder)
        page = page.replace('<body class="demo">', '<body>')
    else:
        media, data = "", read(ROOT / "demo.js")
    if portal:
        page = page.replace('<body', f'<body data-portal="{html.escape(portal)}"', 1)
    page = page.replace('<link rel="stylesheet" href="style.css">',
                        "<style>" + read(ROOT / "style.css") + "</style>")
    for script in ("browse.js", "roster.js", "app.js"):
        page = page.replace(f'<script src="{script}"></script>',
                            "<script>" + read(ROOT / script) + "</script>")
    page = page.replace('<script src="demo.js"></script>',
                        media + "<script>" + data + "</script>")
    OUTPUT.parent.mkdir(exist_ok=True)
    OUTPUT.write_text(page, encoding="utf-8")
    print(OUTPUT)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", type=Path, help="Trusted local archive directory")
    parser.add_argument("--portal", help="Address of the game selection page to link in the menu")
    options = parser.parse_args()
    build(options.data, options.portal)
