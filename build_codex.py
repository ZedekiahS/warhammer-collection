"""Build the portal, the personal page and one standalone page per game from local JSON data.

python build_codex.py                         demo page and portal in dist/codex
python build_codex.py --data DIR --out DIR    real pages from DIR/<game>.json
"""
import argparse
import base64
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


def picture(folder, name):
    """A picture as a data address: from the local art folder when it has one, else the drawn one, else nothing."""
    kinds = {".webp": "webp", ".jpg": "jpeg", ".jpeg": "jpeg", ".png": "png"}
    for suffix, kind in kinds.items():
        source = folder / f"{name}{suffix}" if folder else None
        if source and source.exists():
            return f"data:image/{kind};base64," + base64.b64encode(source.read_bytes()).decode()
    return None


def drawn(name):
    return picture(ROOT / "art", name)


def portraits(folder, game=None):
    """One atlas, five equal panels. Keep custom banners supplied by the user."""
    styles = []
    for i, (key, *_) in enumerate(GAMES):
        if (game is None or game == key) and not picture(folder, key):
            selector = f".g-{key}" if game is None else ".codexbanner"
            styles.append(f"{selector}{{--portrait:var(--standards);--crop:{.15 + i * 24.925:.3f}%}}")
    if not styles:
        return ""
    return f":root{{--standards:url({drawn('standards')})}}\n" + "\n".join(styles)


def look(key, data, folder):
    """Banner, emblems and colours of one game as (css, script). LOOK: faction -> [class, colour, 1 for an own picture]."""
    banner = picture(folder, key) or drawn(f"banner-{key}") or drawn("banner-tow")
    css, looks = [f":root{{--battle:url({banner});--smoke:var(--battle)}}"], {}
    for faction, (emblem, colour) in json.loads(read("art/looks.json"))[key].items():
        own = picture(folder, f"{key}-{faction}")
        name = f"own-{faction}" if own else f"em-{emblem}"
        looks[faction] = [name, colour] + ([1] if own else [])
        rule = f".{name}{{background-image:url({own or drawn('emblem-' + emblem)})}}"
        if rule not in css:
            css.append(rule)
    return "\n".join(css), "const LOOK=" + json.dumps(looks, ensure_ascii=False)


def page(data, label, accent, script=None, key="demo", folder=None):
    shell = read("codex.html").replace("GAME_LABEL", html.escape(label))
    shell = shell.replace('<body>', f'<body data-journal="{key if key != "demo" else "tow"}">', 1)
    art, looks = look(key, data, folder)
    css = read("style.css") + "\n" + read("codex.css") + f"\n:root{{--accent:{accent}}}\n" + art + portraits(folder, key)
    shell = shell.replace('<link rel="stylesheet" href="style.css">\n<link rel="stylesheet" href="codex.css">',
                          f"<style>{css}</style>")
    if script is None:
        script = "const G=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    shell = shell.replace('<script src="codex-demo.js"></script>', f"<script>{looks};\n{script}</script>")
    for name in ("browse.js", "codex.js"):
        shell = shell.replace(f'<script src="{name}"></script>', f"<script>{read(name)}</script>")
    for name in ("roster.js", "squad.js", "regiment.js", "ranks.js", "loadout40.js", "boarding40.js", "draft40.js", "draftranks.js", "muster.js"):
        script = f"<script>{read(name)}</script>" if data is None or "army" in data else ""
        shell = shell.replace(f'<script src="{name}"></script>', script)
    return shell


def shell(title, body, stats, art):
    """Page around the game pages: the portal, or the personal page when it has an element with id "me"."""
    games = [{"k": key, "n": name, "accent": accent, "href": stats[key]["href"], **stats[key]["store"]}
             for key, name, edition, accent in GAMES if key in stats]
    data = json.dumps(games, ensure_ascii=False).replace("<", "\\u003c")
    css = read("style.css") + "\n" + read("codex.css") + "\n" + art
    scripts = ""
    if 'id="me"' in body:
        for name in ("purchases", "battlelog"):
            css += "\n" + read(name + ".css")
            scripts += "<script>" + read(name + ".js") + "</script>"
    return f"""<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer"><title>{title}</title><link rel="icon" href="data:,"><style>{css}</style></head>
<body><div class="portal">{body}</div><script>const GAMES={data}</script><script>{read('me.js')}</script>{scripts}</body></html>"""


def store(name):
    return {"army": f"codex.{name}.army.v1", "own": f"codex.{name}.owned.v1", "mine": f"codex.{name}.mine.v1"}


def game_art(folder):
    """Picture, the part of it that a narrow card shows, and emblem of every game for the portal and the personal page."""
    looks = {"hh": ("seal", 57, 45), "40k": ("eagle", 65, 66), "kt": ("dagger", 68, 60),
             "aos": ("hammerbolt", 76, 50), "tow": ("comet", 65, 40)}
    return "\n".join(f".g-{key}{{--pic:url({picture(folder, key) or drawn('banner-' + key)});--x:{x}%;--y:{y}%;"
                     f"--mark:url({drawn('emblem-' + name)})}}" for key, (name, x, y) in looks.items())


def portal(stats, art):
    cards = []
    for key, title, edition, accent in GAMES:
        info = stats.get(key)
        inner = ('<span class="portrait" aria-hidden="true"></span>'
                 f'<div class="standard-title"><span class="heraldry"><i class="mark"></i></span><h2>{title}</h2><p>{edition}</p>'
                 + (f"<b>{info['count']:,}</b> <small>{info['unit']}</small>" if info else "<small>收录中</small>") + "</div>")
        style = f'style="--accent:{accent}"'
        cards.append(f'<a class="game g-{key}" {style} href="{html.escape(info["href"])}"><div>{inner}</div></a>' if info
                     else f'<div class="game wait g-{key}" {style}><div>{inner}</div></div>')
    return shell("战锤档案馆", f"""<header class="mast"><h1>战锤档案馆</h1><a class="mycard" href="me.html"><h2>我的</h2><div id="mycount"></div></a></header>
<nav class="archive-nav" aria-label="档案"><a aria-current="page" href="index.html">兵种与规则</a><a href="me.html">军表与收藏</a><a href="me.html#purchases">购买记录</a><a href="me.html#battles">对战记录</a></nav>
<nav class="games" aria-label="游戏">{''.join(cards)}</nav>""", stats, art)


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
                (args.out / f"{key}.html").write_text(page(data, title, accent, None, key, args.data / "art"), encoding="utf-8")
                stats[key] = {"href": f"{key}.html", "count": len(data["units"]), "unit": data.get("unitWord", "张单位卡"),
                              "store": store(data["id"])}
    else:
        (args.out / "demo.html").write_text(page(None, "演示", "#40602c", read("codex-demo.js")), encoding="utf-8")
        stats["tow"] = {"href": "demo.html", "count": 4, "unit": "张演示卡", "store": store("demo")}
    folder = args.data / "art" if args.data else None
    art = game_art(folder)
    (args.out / "index.html").write_text(portal(stats, art + portraits(folder)), encoding="utf-8")
    (args.out / "me.html").write_text(shell("我的 · 战锤档案馆", '<div id="me" role="main"></div>', stats, art), encoding="utf-8")
    print(args.out, {key: (info["href"], info["count"]) for key, info in stats.items()})


if __name__ == "__main__":
    main()
