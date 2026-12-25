"""Build the portal, the personal page and one standalone page per game from local JSON data.

python build_codex.py                         demo page and portal in dist/codex
python build_codex.py --data DIR --out DIR    real pages from DIR/<game>.json
"""
import argparse
import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
HH_STORE = {"army": "liber-cn-rosters-v1", "own": "liber-cn-owned-v1", "mine": "liber-cn-mine-v1"}
GAMES = [
    ("hh", "荷鲁斯之乱", "黑暗纪年 · 第三版", "#6d5326"),
    ("40k", "战锤 40,000", "第 11 版", "#7a2323"),
    ("kt", "杀戮小队", "第 3 版", "#8a4a14"),
    ("aos", "西格玛时代", "第 4 版", "#1f5a74"),
    ("tow", "中古战锤", "The Old World", "#40602c"),
]


def read(name):
    return (ROOT / name).read_text(encoding="utf-8-sig")


def page(data, label, accent, script=None):
    shell = read("codex.html").replace("GAME_LABEL", html.escape(label))
    css = read("style.css") + "\n" + read("codex.css") + f"\n:root{{--accent:{accent}}}"
    shell = shell.replace('<link rel="stylesheet" href="style.css">\n<link rel="stylesheet" href="codex.css">',
                          f"<style>{css}</style>")
    if script is None:
        script = "const G=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    shell = shell.replace('<script src="codex-demo.js"></script>', f"<script>{script}</script>")
    shell = shell.replace('<script src="codex.js"></script>', f"<script>{read('codex.js')}</script>")
    for name in ("squad.js", "regiment.js", "ranks.js", "muster.js"):
        script = f"<script>{read(name)}</script>" if data is None or "army" in data else ""
        shell = shell.replace(f'<script src="{name}"></script>', script)
    return shell


def shell(title, body, stats):
    """Page around the game pages: the portal, or the personal page when it has an element with id "me"."""
    games = [{"n": name, "accent": accent, "href": stats[key]["href"], **stats[key]["store"]}
             for key, name, edition, accent in GAMES if key in stats]
    data = json.dumps(games, ensure_ascii=False).replace("<", "\\u003c")
    css = read("style.css") + "\n" + read("codex.css")
    return f"""<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer"><title>{title}</title><link rel="icon" href="data:,"><style>{css}</style></head>
<body><div class="portal">{body}</div><script>const GAMES={data}</script><script>{read('me.js')}</script></body></html>"""


def store(name):
    return {"army": f"codex.{name}.army.v1", "own": f"codex.{name}.owned.v1", "mine": f"codex.{name}.mine.v1"}


def portal(stats):
    cards = []
    for key, title, edition, accent in GAMES:
        info = stats.get(key)
        inner = (f"<div><h2>{title}</h2><p>{edition}</p></div>"
                 + (f"<div><b>{info['count']}</b><small>{info['unit']}</small></div>" if info
                    else "<div><small>收录中</small></div>"))
        style = f'style="--accent:{accent}"'
        cards.append(f'<a class="game" {style} href="{html.escape(info["href"])}">{inner}</a>' if info
                     else f'<div class="game wait" {style}>{inner}</div>')
    return shell("战锤档案馆", f"""<header><h1>战锤档案馆</h1></header>
<a class="mycard" href="me.html"><div><h2>我的</h2><p>全部游戏的军队与收藏</p></div><div id="mycount"></div></a>
<h2 class="gamesh">按游戏查阅单位、武器与规则</h2><nav class="games" aria-label="游戏">{''.join(cards)}</nav>""", stats)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--data", type=Path)
    ap.add_argument("--out", type=Path, default=ROOT / "dist" / "codex")
    ap.add_argument("--hh", help="file name of the Horus Heresy page, relative to --out")
    ap.add_argument("--hh-count", type=int, default=0)
    args = ap.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    stats = {}
    if args.hh:
        stats["hh"] = {"href": args.hh, "count": args.hh_count, "unit": "张单位卡", "store": HH_STORE}
    if args.data:
        for key, title, edition, accent in GAMES[1:]:
            source = args.data / f"{key}.json"
            if source.exists():
                data = json.loads(source.read_text(encoding="utf-8"))
                (args.out / f"{key}.html").write_text(page(data, title, accent), encoding="utf-8")
                stats[key] = {"href": f"{key}.html", "count": len(data["units"]), "unit": data.get("unitWord", "张单位卡"),
                              "store": store(data["id"])}
    else:
        (args.out / "demo.html").write_text(page(None, "演示", "#40602c", read("codex-demo.js")), encoding="utf-8")
        stats["tow"] = {"href": "demo.html", "count": 4, "unit": "张演示卡", "store": store("demo")}
    (args.out / "index.html").write_text(portal(stats), encoding="utf-8")
    (args.out / "me.html").write_text(shell("我的 · 战锤档案馆", '<div id="me" role="main"></div>', stats), encoding="utf-8")
    print(args.out, {key: (info["href"], info["count"]) for key, info in stats.items()})


if __name__ == "__main__":
    main()
