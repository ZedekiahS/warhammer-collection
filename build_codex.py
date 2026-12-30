"""Build the portal, the personal page and one standalone page per game from local JSON data.

python build_codex.py                         demo page and portal in dist/codex
python build_codex.py --data DIR --out DIR    real pages from DIR/<game>.json
"""
import argparse
import base64
import html
import json
import re
from pathlib import Path

from build import analysis_files, shared_style
from model_media import box_images, copy_media, model_images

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


def picture(folder, name, *, game_mark=False):
    """A picture as a data address: from the local art folder when it has one, else the drawn one, else nothing."""
    kinds = {".webp": "webp", ".jpg": "jpeg", ".jpeg": "jpeg", ".png": "png"}
    if game_mark:
        # A JPEG's opaque background would fill the entire mask.
        kinds = {".svg": "svg+xml", ".webp": "webp", ".png": "png"}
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
        stem = f"{key}-{faction}"
        own = picture(folder, stem)
        # A transparent emblem must fit in full, including on units without a model photo.
        insignia = picture(folder / "emblems", stem) if folder and not own else None
        if insignia:
            looks[faction] = [f"insignia ins-{faction}", colour]
            css.append(f".ins-{faction}{{--insignia:url({insignia})}}")
            continue
        name = f"own-{faction}" if own else f"em-{emblem}"
        looks[faction] = [name, colour] + ([1] if own else [])
        rule = f".{name}{{background-image:url({own or drawn('emblem-' + emblem)})}}"
        if rule not in css:
            css.append(rule)
    return "\n".join(css), "const LOOK=" + json.dumps(looks, ensure_ascii=False)


def page(data, label, accent, script=None, key="demo", folder=None, tenth=None):
    shell = read("codex.html").replace("GAME_LABEL", html.escape(label))
    shell = shell.replace('<body>', f'<body data-journal="{key if key != "demo" else "tow"}">', 1)
    art, looks = look(key, data, folder)
    css = shared_style() + "\n" + read("codex.css") + f"\n:root{{--accent:{accent}}}\n" + art + portraits(folder, key)
    shell = shell.replace('<link rel="stylesheet" href="style.css">\n<link rel="stylesheet" href="codex.css">',
                          f"<style>{css}</style>")
    if tenth:
        packs = json.dumps({10: tenth, 11: data}, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
        script = (f"const editions40={packs};\n"
                  'const G=editions40[new URLSearchParams(location.search).get("edition")==="10"?10:11];\n'
                  'if(G.editionNo===10)G.goods40=editions40[11].goods40')
    elif script is None:
        script = "const G=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    if tenth:
        shell = analysis_files(shell, {str(g["editionNo"]): json.dumps(g, ensure_ascii=False, sort_keys=True)
                                       for g in (tenth, data)})
    else:
        shell = analysis_files(shell, {"current": script})
    shell = shell.replace('<script src="codex-demo.js"></script>', f"<script>{looks};\n{script}</script>")
    shell = shell.replace('<link rel="stylesheet" href="models.css">', "<style>" + read("models.css") + "</style>")
    shell = shell.replace('<link rel="stylesheet" href="workshop.css">', "<style>" + read("workshop.css") + "</style>")
    for name in ("browse.js", "models.js", "workshop.js", "field-guide.js", "codex.js"):
        shell = shell.replace(f'<script src="{name}"></script>', f"<script>{read(name)}</script>")
    for name in ("roster.js", "squad.js", "regiment.js", "ranks.js", "loadout40.js", "boarding40.js", "draft40.js", "draftranks.js", "editions40.js", "muster.js"):
        script = f"<script>{read(name)}</script>" if data is None or "army" in data else ""
        shell = shell.replace(f'<script src="{name}"></script>', script)
    return shell


def attach_cards(catalog, cards, goods):
    for k, tip in catalog.get("manual", {}).items():
        if k not in cards or not tip["url"].startswith("https://") or not tip["label"] or not tip["note"]:
            raise ValueError(f"自制模型说明或来源无效: {k}")
    seen, codes = {"custom"}, set()
    for b in catalog["boxes"]:
        ids = [code.upper() for code in b.get("codes", [])]
        if (not isinstance(b["id"], str) or not b["id"] or b["id"] in seen or not b["slots"]
                or not b["url"].startswith("https://") or codes.intersection(ids)
                or len(ids) != len(set(ids)) or any(not c or c != c.strip() for c in ids)
                or b.get("status", "") not in ("", "old", "preview")
                or any(c not in b.get("codes", []) for c in b.get("oldCodes", []))
                or ("mapping" in b and not b["mapping"].startswith("https://"))
                or not b["n"].strip() or len(b["n"]) > 140):
            raise ValueError(f"盒装编号、名称或来源有误: {b['id']}")
        hints = b.get("hintCards", [])
        if len(set(hints)) != len(hints) or any(k not in cards or k in goods for k in hints):
            raise ValueError(f"待清点单位不存在或重复: {b['id']}")
        if "hintCounts" in b and (len(b["hintCounts"]) != len(hints)
                                   or any(type(n) is not int or not 1 <= n <= 9999 for n in b["hintCounts"])):
            raise ValueError(f"清点参考数量与卡片不匹配: {b['id']}")
        if "preferredBuild" in b and (type(b["preferredBuild"]) is not int
                                      or not 1 <= b["preferredBuild"] <= len(b.get("variants", []))):
            raise ValueError(f"默认清单不存在: {b['id']}")
        if "previousModels" in b:
            slot = b["slots"][0]
            if (type(b["previousModels"]) is not int or not 1 <= b["previousModels"] <= 9999
                    or len(b["slots"]) != 1 or b.get("variants") or len(slot["units"]) != 1
                    or slot["units"][0] in goods or b["previousModels"] == slot["models"]):
                raise ValueError(f"原每盒数量仅适用于单一兵种的数量更正: {b['id']}")
        if any(not url.startswith("https://") or not label.strip() for label, url in b.get("evidence", [])):
            raise ValueError(f"复核来源无效: {b['id']}")
        seen.add(b["id"])
        codes.update(ids)
        for build in [b, *b.get("variants", [])]:
            if not build["slots"] or not build["n"].strip():
                raise ValueError(f"空拼装方案: {b['id']}")
            for s in build["slots"]:
                if "mount" in s and any(s["mount"] not in cards.get(k, {}).get("mounts", {}) for k in s["units"]):
                    raise ValueError(f"坐骑不匹配: {b['id']} {s}")
                if "armament" in s and any(s["armament"] not in cards.get(k, {}).get("armaments", {}) for k in s["units"]):
                    raise ValueError(f"武器组不匹配: {b['id']} {s}")
                if "weapon" in s and not any(v[0] == s["weapon"] for v in cards[s["units"][0]].get("loadouts", [])):
                    raise ValueError(f"预选武器不匹配: {b['id']} {s}")
                piece = any(goods.get(k, {}).get("kind") in ("part", "box") for k in s["units"])
                n = s.get("pieces") if piece else s["models"]
                if (not s["units"] or type(n) is not int or not 1 <= n <= 9999
                        or any(k not in cards for k in s["units"])
                        or (piece and s["models"] != 0) or (not piece and "pieces" in s)
                        or (len(s["units"]) > 1 and any(k in goods for k in s["units"])
                            and not all(goods.get(k, {}).get("kind") == "display" for k in s["units"]))):
                    raise ValueError(f"盒装内容与本版单位不匹配: {b['id']} {s}")
    catalog["cards"] = cards


def heresy_cards(folder, catalog):
    """Translate purchased models back into native roster counts, including optional growth."""
    units = json.loads(read(folder / "cards6.json"))
    profiles = json.loads(read(folder / "roster6.json"))["profiles"]
    names = json.loads(read(folder / "factions4.json"))
    fitted = {}
    for box in catalog["boxes"]:
        for build in [box, *box.get("variants", [])]:
            for slot in build["slots"]:
                if slot.get("fitted"):
                    if slot["models"] != 1 or len(slot["units"]) != 1:
                        raise ValueError(f"固定装备需要单个型号: {slot}")
                    fitted.setdefault(slot["units"][0], set()).add(slot["fitted"])
    cards = {}
    for i, (u, profile) in enumerate(zip(units, profiles, strict=True)):
        fac = u["fac"]
        k = fac + "/" + u["key"]
        if k in cards or (fac, u["key"], u["en"]) != (profile["fac"], profile["key"], profile["en"]):
            raise ValueError(f"荷鲁斯之乱单位与建军资料不匹配: {k}")
        base = sum(profile["base"])
        sizes = [[str(base), base, u["cost"], {}]]
        for j, g in enumerate(profile["groups"]):
            if not g.get("grow") or len(g["items"]) != 1:
                continue
            item = g["items"][0]
            delta = sum(item["delta"])
            for n in range(1, g["cap"] + 1):
                count = base + n * delta
                if count > base and all(s[1] != count for s in sizes):
                    sizes.append([str(count), count, u["cost"] + n * item["v"], {f"{j}-0": n}])
        for weapon in sorted(fitted.get(k, ())):
            entries = [(j, n, item) for j, g in enumerate(profile["groups"]) if not g.get("grow")
                       for n, item in enumerate(g["items"]) if item["name"] == weapon]
            if base != 1 or len(entries) != 1:
                raise ValueError(f"固定武器与编制不匹配: {k} {weapon}")
            j, n, item = entries[0]
            sizes.append([weapon, 1, u["cost"] + item["v"], {f"{j}-{n}": 1}])
        cards[k] = dict(id=i + 1000, side="" if fac == "Common" else fac, n=u["cn"], en=u["en"],
                        card=json.dumps([fac, u["en"]], ensure_ascii=False, separators=(",", ":")),
                        f=names[fac], sizes=sizes)
    return cards


def stock_rules(folder, key, data):
    """Only mark restrictions known to the active rules. Packaging age is recorded per purchase."""
    teams = None
    if key == "kt":
        path = folder / "kt-classified.json"
        if path.is_file():
            rules = json.loads(path.read_text(encoding="utf-8-sig"))
            teams = set(rules["teams"])
            if (not teams or not teams <= {f["id"] for f in data["fac"]}
                    or not rules["source"].startswith("https://") or not rules["name"].strip()):
                raise ValueError("KT 赛事名单与本版队伍或来源不匹配")
            data["army"]["classified"] = rules
    parts = {k for r in data["army"].get("ror", []) for k, *_ in r["u"]} if key == "aos" else set()
    legacy = set(data["army"].get("renegadeBooks", {})) if key == "tow" else set()
    for u in data["units"]:
        label, hold = "", False
        if key == "tow":
            if u.get("leg"):
                label = "社区版 · 需选对应军书"
            elif u["f"] in legacy:
                label = "传承军表 · 参赛前核对赛制"
        elif key == "aos" and "O" in u.get("fl", ""):
            label, hold = "上赛季战卷", True
        elif key == "aos" and u.get("buy", {}).get("own"):
            if u["k"] in parts:
                label = "著名兵团配套 · 不单独建军"
            else:
                label, hold = "无独立建军选项", True
        elif key in ("40k", "aos") and u.get("leg"):
            if key == "aos" and u["f"] in ("BS", "BoC"):
                label = "传奇军队专用"
            else:
                label, hold = "传奇卡 · 常规建军跳过", True
        elif teams and u["f"] not in teams:
            label = "三版可用 · 队伍已退出 Classified"
        if label:
            u["stockLabel"] = label
        if hold:
            u["stockOnly"] = True


def stock_card(card, u):
    if u.get("stockLabel"):
        card["stockLabel"] = u["stockLabel"]
    if u.get("stockOnly"):
        card["stockOnly"] = True


def game_boxes(folder, key, data):
    source = folder / f"boxes-{key}.json"
    if not source.exists():
        return None
    catalog = json.loads(source.read_text(encoding="utf-8-sig"))
    if key == "hh":
        if not data:
            raise ValueError("请用 --hh-data 指定与荷鲁斯之乱页面相同的本地资料目录")
        cards = heresy_cards(data, catalog)
    else:
        factions = {f["id"]: f["n"] for f in data["fac"]}
        cards = {}
        defaults = catalog.pop("defaults", {})
        prices = catalog.pop("prices", {})
        supplied = {k for b in catalog["boxes"] for build in [b, *b.get("variants", [])]
                    for s in build["slots"] if "armament" in s for k in s["units"]}
        for u in data["units"]:
            buy = u.get("buy")
            if not buy or buy.get("feature") or buy.get("mixed"):
                continue
            k = u["k"]
            card = dict(n=u["n"], en=u["en"], f=factions[u["f"]])
            if key == "tow":
                # Unit size in Old World is a range of ranks. A handler may be included per beast.
                base, end = buy["a"], buy["z"] or 999
                models = 1 + buy.get("pack", {}).get("included", 0)
                gear = defaults.get(k, {})
                # Some handlers are separate models in the minimum unit. Keep that whole group.
                extra = sum(gear.get(g["q"] + ":" + item["k"], 0) for g in u.get("kit", [])
                            for item in g["i"] if item.get("extra"))
                flat, each = prices.get(k, [0, 0])
                card.update(sizes=[[str(base), models * base + extra, (buy["p"] + each) * base + flat]])
                if not extra:
                    card["ranks"] = [end, models, flat, buy["p"] + each]
                if gear:
                    card["gear"] = gear
                if k in supplied:
                    # Fixed weapon teams use one mutually exclusive, per-model equipment group.
                    options = [x for g in u.get("kit", []) if g["q"] == "e" for x in g["i"]]
                    base = [x for x in options if gear.get("e:" + x["k"])]
                    if len(base) == 1 and all(x.get("m") and x.get("x") == "_" for x in options):
                        card["armaments"] = {x["k"]: [x["n"], x.get("p", 0) - base[0].get("p", 0)]
                                             for x in options}
                mounts = [x for g in u.get("kit", []) if g["q"] == "m" for x in g["i"]]
                if mounts:
                    base_cost = sum(x.get("p", 0) for x in mounts if gear.get("m:" + x["k"]))
                    card["mounts"] = {x["k"]: [x["n"], x.get("p", 0) - base_cost] for x in mounts}
            else:
                sizes = buy["s"]
                if key == "kt":
                    # These are alternative weapons for one operative, never additional bodies.
                    sizes = sizes[:1]
                card["sizes"] = [[s[0], s[2], s[3][0]] for s in sizes]
                if key == "kt" and len(buy["s"]) > 1:
                    card["loadouts"] = [[s[0], s[1]] for s in buy["s"]]
            stock_card(card, u)
            cards[k] = card
    goods = catalog.pop("goods", {})
    if goods:
        for k, item in goods.items():
            if (not k.startswith("@") or item.get("f") != "NA"
                    or item.get("kind") not in ("display", "part", "box")
                    or (key == "hh" and item["kind"] == "box")):
                raise ValueError(f"任务模型编号或分类有误: {k}")
            cards[k] = dict(item, f="其他收藏")
        if key != "hh":
            data["goods40"] = goods
    attach_cards(catalog, cards, goods)
    return catalog


def inventory40(data):
    factions = {f["id"]: f["n"] for f in data["fac"]}
    # The personal page needs costs and counts for the inventory summary, never a copy of the rulebook.
    cards = {}
    for u in data["units"]:
        if not u.get("buy"):
            continue
        buy = u["buy"]
        fees = {f"{i}:{x[1]}": x[2] for i, g in enumerate(u.get("opt", []))
                for x in g["i"] if len(x) > 2 and x[2]}
        cards[u["k"]] = dict(n=u["n"], en=u["en"], f=factions[u["f"]],
                             sizes=[[s[0], s[2], s[3][0]] for s in buy["s"]])
        stock_card(cards[u["k"]], u)
        sub = " · ".join(u.get("fk", []))
        if sub:
            cards[u["k"]]["sub"] = sub
        if fees:
            cards[u["k"]]["fees"] = fees
        if buy.get("b"):
            cards[u["k"]]["base"] = buy["b"][:2]
    return cards


def mission_deck10(folder, eleven):
    """A local ten-edition pack is independent of the dispositions table used in eleven."""
    path = folder / "missions40-10.json"
    if not path.is_file():
        return None
    p = json.loads(path.read_text(encoding="utf-8-sig"))
    cards, primary, deployments = p["cards"], p["primary"], p["deployments"]
    if (not p["id"] or p["id"] == eleven.get("id")
            or len({c["en"] for c in cards}) != len(cards)
            or sum(bool(c.get("fixed")) and not c.get("noTournament") for c in cards) < 2
            or sum(c.get("swap") != "mandatory" for c in cards) < 2
            or any(c.get("swap") not in (None, "redeal", "r1", "mandatory") for c in cards)
            or any(t.get("effect") not in (None, "adapt") for t in p["twists"])
            or not p["pool"] or not p["challenges"]
            or any(not url.startswith("https://") for _, url in p["sources"])):
        raise ValueError("十版任务牌组、标识或来源有误")
    for kind in ("strike", "incursion", "asym"):
        if (not any(d["kind"] == kind for d in deployments)
                or not any(c["kind"] == ("asym" if kind == "asym" else "normal") for c in primary)):
            raise ValueError(f"十版任务缺少主任务或部署牌: {kind}")
    codes = set()
    for row in p["pool"]:
        i, j = row["primary"], row["deployment"]
        if (not row["code"] or row["code"] in codes
                or not 0 <= i < len(primary) or primary[i]["kind"] != "normal"
                or not 0 <= j < len(deployments) or deployments[j]["kind"] != "strike"
                or any(not 1 <= n <= len(p["layouts"]) for n in row["layouts"])):
            raise ValueError(f"十版锦标赛组合有误: {row['code']}")
        codes.add(row["code"])
    return p


def journals40(folder, data):
    """Optional local catalog. Resolve cards against this exact release before shipping it."""
    extra = {}
    for name in ("boxes40", "missions40"):
        source = folder / (name + ".json")
        if source.is_file():
            extra[name] = json.loads(source.read_text(encoding="utf-8-sig"))
    if "boxes40" in extra:
        factions = {f["id"]: f["n"] for f in data["fac"]}
        cards = inventory40(data)
        catalog = extra["boxes40"]
        # Stock can include loose parts, sealed boxes and display models. None are army cards.
        goods = catalog.pop("goods", {})
        if goods:
            data["goods40"] = goods
            factions["NA"] = "其他收藏"
            for k, g in goods.items():
                if (not k.startswith("@") or k in cards or g["kind"] not in ("part", "box", "display")
                        or g["f"] not in factions or not g["n"].strip()):
                    raise ValueError(f"实物条目有误: {k}")
                cards[k] = dict(g, f=factions[g["f"]])
        products = {u["k"]: u for u in data["units"] if u.get("buy")}
        for a in catalog.get("assemble", []):
            u = products[a["u"]]
            keys = {f"{i}:{x[1]}" for i, g in enumerate(u.get("opt", [])) for x in g["i"]}
            if not a["slots"] or u["buy"]["s"][0][2] != 1 or any(
                    not s["parts"] or not s["n"] or any(
                        goods.get(k, {}).get("kind") != "part" or (v and v not in keys)
                        for k, v in s["parts"].items()) for s in a["slots"]):
                raise ValueError(f"组装部件或换装项目无效: {u['n']}")
        if "assemble" in catalog:
            data["assemble40"] = catalog.pop("assemble")
        for team in catalog.get("mixed", []):
            u, needs = products[team["u"]], team["needs"]
            if not needs or team["u"] in needs or any(
                    k not in products or type(n) is not int or n <= 0 for k, n in needs.items()):
                raise ValueError(f"小队的来源模型无效: {u['n']}")
            if "kit" in team:
                if goods.get(team["kit"], {}).get("kind") != "part" or len(needs) != 1:
                    raise ValueError(f"改装套件或本体无效: {u['n']}")
                if "spare" in team:
                    k, n = next(iter(needs.items()))
                    if goods.get(team["spare"], {}).get("kind") != "display" or any(
                            s[2] != n + 1 for s in products[k]["buy"]["s"]):
                        raise ValueError(f"改装后保留的模型与原编制不符: {u['n']}")
            elif len(needs) < 2 or sum(needs.values()) != u["buy"]["s"][0][2]:
                raise ValueError(f"混编小队与单位组成不符: {u['n']}")
        if "mixed" in catalog:
            data["mixed40"] = catalog.pop("mixed")
        attach_cards(catalog, cards, goods)
    if "missions40" in extra:
        m = extra["missions40"]
        n = len(m["dispositions"])
        cards = {c["en"] for c in m["cards"]}
        if (len(cards) != len(m["cards"]) or len(cards) < 3 or sum(bool(c.get("fixed")) for c in m["cards"]) < 2
                or not n or len(m["primary"]) != n or any(len(row) != n for row in m["primary"])
                or not m["id"] or any(c.get("swap") not in (None, "pair", "redeal", "r1", "mandatory") for c in m["cards"])
                or any(c.get("swap") == "pair" and c["pair"] not in cards for c in m["cards"])
                or any(t.get("effect") not in (None, "mirror", "exchange") for t in m.get("twists", []))
                or any(not url.startswith("https://") for _, url in m["sources"])):
            raise ValueError("任务牌重复、互斥条件或主任务对照表有误")
        for d in m.get("deployments", []):
            if not d["url"].startswith("https://"):
                raise ValueError(f"部署图链接有误: {d['en']}")
            if "zone" in d:
                coords = [*d["zone"], d["line"], d["home"], d["side"]]
                if (d["edge"] not in ("左", "上") or d["line"] == [22, 30] or not 0 <= d.get("radius", 0) <= 22
                        or any(not (0 <= x <= 44 and 0 <= y <= 60) for x, y in coords)):
                    raise ValueError(f"部署图坐标有误: {d['en']}")
    tenth = mission_deck10(folder, extra.get('missions40', {}))
    if tenth:
        extra['missions10'] = tenth
    return extra


def game_missions(folder, key):
    """A release owns its plan/card order. Change id if a rule or that order changes."""
    path = folder / f"missions-{key}.json"
    if not path.exists():
        return
    p = json.loads(path.read_text(encoding="utf-8"))

    def require(ok, field):
        if not ok:
            raise ValueError(f"{path.name}: invalid {field}")

    def captions(rows):
        return rows and all(isinstance(r.get(k), str) and r[k].strip() for k in ("n", "t") for r in rows)

    def kinds(field, names):
        keys = [r["kind"] for r in p[field]]
        require(len(keys) == len(set(keys)) and set(keys) == set(names.split()), field)

    def natural(n):
        return type(n) is int and 0 <= n <= 999999

    def point(xy):
        return len(xy) == 2 and all(type(x) in (int, float) and 0 <= x <= 100 for x in xy)

    require(all(isinstance(p.get(k), str) and p[k].strip() for k in ("id", "title", "intro", "url")), "header")
    require(p["url"].startswith("https://"), "url")
    plans, cards = p["plans"], p["cards"]
    require(captions(plans) and cards and all(c["n"] and isinstance(c["t"], str) for c in cards), "plans/cards")
    for r in plans:
        if "layout" not in r:
            continue
        chart = r["layout"]
        require(key in ("aos", "tow") and chart["url"].startswith("https://"), "layout source")
        require(len(chart["zones"]) == 2 and all(areas and all(len(poly) >= 3 and all(map(point, poly))
                for poly in areas) for areas in chart["zones"]), "territories")
        if key == "aos":
            for group, tags in (("goals", "LSCH"), ("terrain", "APOapo")):
                require(chart[group] and all(tag in set(tags) and point(xy) for tag, *xy in chart[group]), group)
        else:
            require(chart.get("note") and "goals" not in chart, "deployment note")
    if key == "hh":
        kinds("plans", "supplies scatter unknown aftermath challenge attrition hill fault road")
        kinds("maps", "corners short long flank push spear")
        require(captions(p["maps"]) and len(p["controls"]) == 3, "maps/controls")
        require([r["kind"] for r in cards] == ["leader", "giant", "through", "first"], "secondaries")
        for r in plans:
            require(len(r["vp"]) == 4 and all(map(natural, r["vp"] + r["values"])) and r.get("group"), r["n"])
    if key == "aos":
        require(len({c["en"] for c in cards}) == len(cards), "tactics")
        for c in cards:
            steps = c["steps"]
            require(len(steps) == 3 and captions(steps) and all(natural(s["vp"]) for s in steps), c["n"])
        for r in plans:
            require(r["checks"] and all(s["n"] and s["when"] in ("first", "all", "later")
                                        and natural(s["vp"]) for s in r["checks"]), r["n"])
            for j, check in enumerate(r["checks"]):
                for field in ("requires", "excludes"):
                    refs = check.get(field, [])
                    require(isinstance(refs, list) and all(natural(i) and i < j for i in refs), field)
                for i in check.get("requires", []):
                    require(r["checks"][i]["when"] in ("all", check["when"]), "inactive prerequisite")
    if key == "kt":
        kinds("plans", "secure loot transmit align sacred key signal unlock sequence")
        kinds("cards", "recon flares scan targets blood trophies search perimeter rite sabotage devices intercept")
        require(p["zones"] and p["initiative"] and p["teams"], "setup")
        if "layouts" in p:
            require(len(p["layouts"]) == len(p["zones"]), "killzone maps")
            for maps in p["layouts"]:
                require(len(maps) == 6 and all(r["edge"] in ("top", "bottom", "left", "right")
                        and r["url"].startswith("https://") and len(r["points"]) == 3
                        and all(map(point, r["points"])) for r in maps), "killzone layout")
        types = {c["type"] for c in cards}
        require(len({t["id"] for t in p["teams"]}) == len(p["teams"]), "teams")
        for t in p["teams"]:
            require(t["types"] and all(x in types for x in t["types"] + [deck for _, deck in t["aspects"]]), t["id"])
        for n in range(5, 15):
            limits = p["grades"][str(n)]
            require(len(limits) == 5 and sorted(set(limits)) == limits and limits[-1] == n, "kill grades")
    if key == "tow":
        kinds("plans", "glory hill lines pass meeting encircle")
        kinds("extras", "baggage feature quarters strategic")
        extras = {c["kind"] for c in p["extras"]}
        for r in plans:
            allowed = set(r.get("allowed", extras))
            require(allowed <= extras and (not r["feature"] or "feature" in allowed)
                    and (not r["markers"] or "strategic" in allowed), "scenario objectives")
        require(captions(p["extras"]) and all(c["kind"] in ("repeat", "standards", "once")
                                               and natural(c["vp"]) for c in cards), "objectives")
        require(all(r["end"] and set(r["end"]) <= {0, 1, 2} and r["markers"] in (0, 2, 3, 4)
                    and type(r["feature"]) is bool for r in plans), "conditions")
        require(p["bands"] and all(len(r) == 4 and all(map(natural, r)) and r[1:] == sorted(r[1:])
                                    for r in p["bands"]) and p["bands"][-1][0] == 999999, "bands")
    return p


def studio_catalog(folder):
    path = folder / "studio.json"
    if not path.is_file():
        return {}
    source = json.loads(path.read_text(encoding="utf-8-sig"))
    for game in source.get("guides", {}).values():
        for slugs in game.values():
            if not isinstance(slugs, list) or not all(re.fullmatch("[a-z0-9-]+", s) for s in slugs):
                raise ValueError("拼装说明书索引无效")
    if source.get("paints"):
        if not source.get("license") or not re.fullmatch("[0-9a-f]{40}", source["revision"]):
            raise ValueError("缺少色卡来源或许可")
        for brand, line, name, code, colour, retired, metal in source["paints"]:
            if not (brand and name and re.fullmatch("#[a-fA-F0-9]{6}", colour)
                    and all(isinstance(v, str) for v in (brand, line, name, code))
                    and all(isinstance(v, bool) for v in (retired, metal))):
                raise ValueError("色卡记录无效")
    return source


def studio_arms(units):
    # Only the names shown on each profile. A profile can include optional weapons.
    return {u["k"]: list(dict.fromkeys(row[0] for group in u.get("wp", []) for row in group["r"]))
            for u in units if u.get("wp")}


def shell(title, body, stats, art, journals=None):
    """Page around the game pages: the portal, or the personal page when it has an element with id "me"."""
    games = [{"k": key, "n": name, "edition": "第 10 / 11 版" if "count10" in stats[key] else edition, "accent": accent, "href": stats[key]["href"], **stats[key]["store"]}
             for key, name, edition, accent in GAMES if key in stats]
    data = json.dumps(games, ensure_ascii=False).replace("<", "\\u003c")
    css = shared_style() + "\n" + read("codex.css") + "\n" + art
    scripts = ""
    if 'id="me"' in body:
        local = json.dumps(journals or {}, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
        scripts = f"<script>const JOURNALS={local}</script>"
        scripts += "<script>" + read("field-guide.js") + "</script>"
        scripts += "<script>" + read("missions10.js") + "</script>"
        for name in ("boxes40", "purchases", "missions40", "operations", "battlelog", "workshop", "archive", "field-console", "studio", "chronicle"):
            css += "\n" + read(name + ".css")
            scripts += "<script>" + read(name + ".js") + "</script>"
        css += "\n" + read("planning.css")
        for name in ("workshop-hub", "planning-core", "planning", "impact", "chronicle-core", "worlds", "match-check", "model-checks", "care", "debrief", "club-core", "club"):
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
    emblems = folder / "emblems" if folder else None
    css = []
    for key, (name, x, y) in looks.items():
        banner = picture(folder, key) or drawn("banner-" + key)
        icon = picture(emblems, key, game_mark=True)
        mark = f"--insignia:url({icon})" if icon else f"--mark:url({drawn('emblem-' + name)})"
        css.append(f".g-{key}{{--pic:url({banner});--x:{x}%;--y:{y}%;{mark}}}")
    return "\n".join(css)


def portal(stats, art):
    cards = []
    for key, title, edition, accent in GAMES:
        info = stats.get(key)
        count_label = ""
        unit = info["unit"] if info else ""
        if info and "count10" in info:
            edition = f"第 10 版 · {info['count10']:,} 张"
            count_label = "<small>第 11 版 · </small>"
            unit = "张"
        inner = ('<span class="portrait" aria-hidden="true"></span>'
                 f'<div class="standard-title"><span class="heraldry"><i class="mark"></i></span><h2>{title}</h2><p>{edition}</p>'
                 + (f"{count_label}<b>{info['count']:,}</b> <small>{unit}</small>" if info else "<small>收录中</small>") + "</div>")
        style = f'style="--accent:{accent}"'
        cards.append(f'<a class="game g-{key}" {style} href="{html.escape(info["href"])}"><div>{inner}</div></a>' if info
                     else f'<div class="game wait g-{key}" {style}><div>{inner}</div></div>')
    return shell("战锤档案馆", f"""<header class="mast"><h1>战锤档案馆</h1><a class="mycard" href="me.html"><h2>我的</h2><div id="mycount"></div></a></header>
<nav class="archive-nav" aria-label="档案"><a aria-current="page" href="index.html">兵种与规则</a><a href="me.html">军表与收藏</a><a href="me.html#workshop">模型工坊</a><a href="me.html#planning">备战与愿望单</a><a href="me.html#purchases">购买记录</a><a href="me.html#battles">对战记录</a><a href="me.html#forces">军团史册</a><a href="me.html#events">约战与好友</a><a href="me.html#backup">档案备份</a></nav>
<nav class="games" aria-label="游戏">{''.join(cards)}</nav>""", stats, art)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--data", type=Path)
    ap.add_argument("--out", type=Path, default=ROOT / "dist" / "codex")
    ap.add_argument("--hh", help="file name of the Horus Heresy page, relative to --out")
    ap.add_argument("--hh-count", type=int, default=0)
    ap.add_argument("--hh-data", type=Path, help="Same local data used by build.py for the linked page")
    args = ap.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    stats = {}
    journals = {}
    if args.hh:
        stats["hh"] = {"href": args.hh, "count": args.hh_count, "unit": "张单位卡", "store": HH_STORE}
    if args.data:
        arms = {}
        journals["studio"] = dict(studio_catalog(args.data), arms=arms)
        if args.hh:
            figures = model_images(args.data, args.out, "hh")
            boxes = game_boxes(args.data, "hh", args.hh_data)
            if boxes:
                arms["hh"] = {u["fac"] + "/" + u["key"]: list(dict.fromkeys(
                    row[1] or row[0] for _, group in u["gear"] for row in group))
                    for u in json.loads(read(args.hh_data / "cards6.json"))}
                box_images(args.data, args.out, "hh", boxes, figures)
                journals.setdefault("catalogs", {})["hh"] = boxes
        for key, title, edition, accent in GAMES[1:]:
            source = args.data / f"{key}.json"
            if source.exists():
                data = json.loads(source.read_text(encoding="utf-8"))
                figures = model_images(args.data, args.out, key, data["units"])
                stock_rules(args.data, key, data)
                tenth = None
                if key == "40k":
                    journals.update(journals40(args.data, data))
                    if pack := journals.get("missions10"):
                        copy_media(args.data, args.out, pack["layouts"] + [d["map"] for d in pack["deployments"]])
                    if journals.get("boxes40", {}).get("boxes"):
                        box_images(args.data, args.out, key, journals["boxes40"], figures)
                        data["boxCatalog"] = True
                    archive = args.data / "40k-10.json"
                    if archive.is_file():
                        tenth = json.loads(archive.read_text(encoding="utf-8-sig"))
                        if (tenth["id"] != data["id"] or data["id"] != "40k"
                                or not tenth["army"].get("singleDetachment") or data["army"].get("singleDetachment")
                                or tenth["edition"] == data["edition"]):
                            raise ValueError("40K 版本与建军规则不匹配")
                        # Shared purchases must have an unambiguous physical card in each direction.
                        old = {u["k"]: u["f"] for u in tenth["units"] if u.get("buy")}
                        current = {u["k"]: u["f"] for u in data["units"] if u.get("buy")}
                        aliases = tenth.get("stockAliases", {})
                        if (len(set(aliases.values())) != len(aliases)
                                or any(a not in old or b not in current or a in current or b in old
                                       or old[a] != current[b] for a, b in aliases.items())):
                            raise ValueError("40K 跨版实物映射必须在同派系的不同编号间一一对应")
                        model_images(args.data, args.out, "40k-10", tenth["units"])
                        copy_media(args.data, args.out, [
                            row[5]["file"] for unit in tenth["units"] for sec in unit.get("sec", [])
                            for row in sec["items"] if len(row) > 5 and row[5]
                        ])
                        stock_rules(args.data, key, tenth)
                        data["editionNo"], tenth["editionNo"] = 11, 10
                        if data.get("boxCatalog"):
                            tenth["boxCatalog"] = True
                            cards10 = inventory40(tenth)
                            for code, (unit, size) in tenth.get("displayCards", {}).items():
                                if (data.get("goods40", {}).get(code, {}).get("kind") != "display"
                                        or not any(s[0] == size for s in cards10.get(unit, {}).get("sizes", []))):
                                    raise ValueError(f"40K 十版实物或规格未找到: {code}")
                            journals["boxes40"]["cards10"] = cards10
                            journals["boxes40"]["aliases"] = aliases
                            if tenth.get("displayCards"):
                                journals["boxes40"]["displayCards"] = tenth["displayCards"]
                else:
                    boxes = game_boxes(args.data, key, data)
                    if boxes:
                        box_images(args.data, args.out, key, boxes, figures)
                        journals.setdefault("catalogs", {})[key] = boxes
                        data["boxCatalog"] = True
                arms[key] = studio_arms(data["units"])
                if tenth:
                    arms["40k-10"] = studio_arms(tenth["units"])
                (args.out / f"{key}.html").write_text(page(data, title, accent, None, key, args.data / "art", tenth), encoding="utf-8")
                stats[key] = {"href": f"{key}.html", "count": len(data["units"]), "unit": data.get("unitWord", "张单位卡"),
                              "store": store(data["id"])}
                if tenth:
                    stats[key]["store"]["army10"] = "codex.40k.10.army.v1"
                    stats[key]["count10"] = len(tenth["units"])
        for key in stats:
            if key != "40k":
                pack = game_missions(args.data, key)
                if pack:
                    journals.setdefault("operations", {})[key] = pack
    else:
        (args.out / "demo.html").write_text(page(None, "演示", "#40602c", read("codex-demo.js")), encoding="utf-8")
        stats["tow"] = {"href": "demo.html", "count": 4, "unit": "张演示卡", "store": store("demo")}
    folder = args.data / "art" if args.data else None
    art = game_art(folder)
    (args.out / "index.html").write_text(portal(stats, art + portraits(folder)), encoding="utf-8")
    (args.out / "me.html").write_text(shell("我的 · 战锤档案馆", '<div id="me" role="main"></div>', stats, art, journals), encoding="utf-8")
    print(args.out, {key: (info["href"], info["count"]) for key, info in stats.items()})


if __name__ == "__main__":
    main()
