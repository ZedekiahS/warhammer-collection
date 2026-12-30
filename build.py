"""Build a standalone archive from the demo or a trusted, local data directory."""
import argparse
import base64
import hashlib
import html
import json
from pathlib import Path

from model_media import model_images

ROOT = Path(__file__).resolve().parent
SOURCES = {
    "org": "orgplus6", "units3": "cards6", "weapons": "weapons6",
    "armours": "armoury6", "factions": "factions4", "traits3": "traits3",
    "lab": "labels4", "commonRules": "rules6",
}
OUTPUT = ROOT / "dist" / "index.html"


def read(path):
    return path.read_text(encoding="utf-8-sig")


def shared_style():
    """Keep the shared backdrop available when a single HTML file is opened offline."""
    image = base64.b64encode((ROOT / "art" / "armoury.webp").read_bytes()).decode()
    return read(ROOT / "style.css").replace("art/armoury.webp", "data:image/webp;base64," + image)


def analysis_files(page, sources):
    """Track the active rules data separately for each edition, even if dates match."""
    revisions = {key: hashlib.sha256(source.encode()).hexdigest()[:12] for key, source in sources.items()}
    page = page.replace('<link rel="stylesheet" href="analysis.css">',
                        "<style>" + read(ROOT / "analysis.css") + "</style>")
    for name in ("combat", "tactics", "impact"):
        tag = "const ruleRevisions=" + json.dumps(revisions) + ";\n" if name == "impact" else ""
        page = page.replace(f'<script src="{name}.js"></script>', "<script>" + tag + read(ROOT / (name + ".js")) + "</script>")
    return page


def attach_roster(data, roster):
    """Join by verified positions. Saved armies reference positions, not display names."""
    units, tabs = data["units3"], data["org"]["tabs"]
    if (roster["version"] != 1 or len(roster["profiles"]) != len(units)
            or len(roster["tabs"]) != len(tabs)):
        raise ValueError("roster6.json 与单位卡或编制表版本不匹配")
    for i, (unit, profile) in enumerate(zip(units, roster["profiles"])):
        if any(unit[k] != profile[k] for k in ("key", "fac", "role", "en")):
            raise ValueError(f"单位卡 {i + 1000} 与换装数据顺序不一致")
        groups = profile["groups"]
        keys = {f"{g}-{j}" for g, group in enumerate(groups)
                for j in range(len(group["items"]))}
        for g, group in enumerate(groups):
            if "table" in group and not 0 <= group["table"] < len(data["armours"]):
                raise ValueError(f"单位卡 {i + 1000} 第 {g} 组军械表不存在")
            if any(not 0 <= idx < len(groups) for field in ("when", "unless")
                   for idx in group.get(field, [])):
                raise ValueError(f"单位卡 {i + 1000} 第 {g} 组前置组不存在")
            for item in group["items"]:
                if "delta" in item and len(item["delta"]) != len(profile["base"]):
                    raise ValueError(f"单位卡 {i + 1000} 第 {g} 组模型数量维度不符")
                for obj in (group, item, item.get("arm", {})):
                    for field in ("needs", "excludes", "remaining", "availableAfter", "with", "without"):
                        if not keys.issuperset(obj.get(field, [])):
                            raise ValueError(f"单位卡 {i + 1000} 第 {g} 组引用不存在的选项 {field}")
        unit["roster"] = profile
    for i, (tab, rules) in enumerate(zip(tabs, roster["tabs"])):
        if any(tab[k] != rules[k] for k in ("i", "en", "typ")):
            raise ValueError(f"编制表 {i} 与规则数据顺序不一致")
        for key in ("only", "army", "by", "lords", "smith", "ride"):
            if key in tab and key not in rules:
                raise ValueError(f"编制表 {i} 缺少结构化字段 {key}")
        tab.update(rules)
    by_code = {r["code"]: r for r in data["commonRules"]}
    expected = {r["code"] for r in data["commonRules"] if r["cat"] in ("专属优选", "骑士阶级")}
    if {entry["code"] for entry in roster["advantages"]} != expected:
        raise ValueError("优选增益或骑士阶级与规则卡不匹配")
    for entry in roster["advantages"]:
        by_code[entry["code"]]["prime"] = entry["rule"]
    data["org"]["policy"] = roster["policy"]


def local_data(folder, models=None):
    data = {key: json.loads(read(folder / f"{stem}.json"))
            for key, stem in SOURCES.items()}
    attach_roster(data, json.loads(read(folder / "roster6.json")))
    transport = json.loads(read(folder / "transport6.json"))
    units = data["units3"]
    model_images(models or folder, OUTPUT.parent, "hh", units)
    if len(transport["profiles"]) != len(units) or any(
        (s["key"], s["fac"]) != (u["key"], u["fac"]) or len(s["models"]) != len(u["roster"]["base"])
        for s, u in zip(transport["profiles"], units)
    ):
        raise ValueError("transport6.json 与单位或模型顺序不一致")
    data["org"]["transport"] = transport
    missions = json.loads(read(folder / "missions6.json"))
    data["org"]["missions"] = missions
    data["org"]["tabs"].extend(missions["tabs"])
    choices = data["org"]["policy"]["choices"]
    choices.pop("titanMission", None)
    choices["mission"] = missions["choice"]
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


def build(folder=None, portal=None, boxes=False):
    OUTPUT.parent.mkdir(exist_ok=True)
    page = read(ROOT / "index.html")
    if folder:
        media, data = local_data(folder, boxes.parent if isinstance(boxes, Path) else None)
        page = page.replace('<body class="demo">', '<body>')
    else:
        media, data = "", read(ROOT / "demo.js")
    page = analysis_files(page, {"hh": data})
    if portal:
        if boxes:
            page = page.replace('<body', '<body data-boxes', 1)
            if isinstance(boxes, Path):
                goods = json.loads(read(boxes)).get("goods", {})
                data += ";\nconst shelfGoods6=" + json.dumps(goods, ensure_ascii=False).replace("<", "\\u003c")
        page = page.replace('<body', f'<body data-journal="hh" data-portal="{html.escape(portal)}"', 1)
    page = page.replace('<link rel="stylesheet" href="style.css">',
                        "<style>" + shared_style() + "</style>")
    page = page.replace('<link rel="stylesheet" href="models.css">', "<style>" + read(ROOT / "models.css") + "</style>")
    page = page.replace('<link rel="stylesheet" href="workshop.css">', "<style>" + read(ROOT / "workshop.css") + "</style>")
    for script in ("browse.js", "models.js", "roster.js", "workshop.js", "field-guide.js", "models6.js", "transport6.js", "missions6.js", "draft6.js", "app.js"):
        page = page.replace(f'<script src="{script}"></script>',
                            "<script>" + read(ROOT / script) + "</script>")
    page = page.replace('<script src="demo.js"></script>',
                        media + "<script>" + data + "</script>")
    OUTPUT.write_text(page, encoding="utf-8")
    print(OUTPUT)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", type=Path, help="Trusted local archive directory")
    parser.add_argument("--portal", help="Address of the game selection page to link in the menu")
    parser.add_argument("--boxes", nargs="?", const=True, type=Path, help="Link to the box catalog and optionally read its HH parts list")
    options = parser.parse_args()
    build(options.data, options.portal, options.boxes)
