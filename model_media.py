"""Read optional local product photos and publish only the referenced files."""
import filecmp
import json
import re
import shutil


def copy_media(folder, out, files):
    """Only ship assets referenced by the selected local catalogs."""
    if not files:
        return
    dest = out / "media"
    dest.mkdir(exist_ok=True)
    for name in sorted(set(files)):
        if not re.fullmatch(r"[a-zA-Z0-9_-]+\.(?:jpg|png|webp)", name):
            raise ValueError(f"无效的本地图片名: {name}")
        src = folder / "media" / name
        dst = dest / name
        if not src.is_file() or src.is_symlink() or dst.is_symlink():
            raise ValueError(f"缺少本地图片或引用了链接: {name}")
        if src.resolve() != dst.resolve() and (not dst.exists() or not filecmp.cmp(src, dst, shallow=False)):
            shutil.copyfile(src, dst)


def model_images(folder, out, key, rows=None):
    path = folder / f"models-{key}.json"
    if not path.is_file():
        return {}
    figures = json.loads(path.read_text(encoding="utf-8-sig"))
    files = []
    for k, row in figures.items():
        for figure in ([row, row["member"]] if "member" in row else [row]):
            page = figure.get("page")
            reference = (isinstance(page, int) and page > 0) if page is not None else figure.get("sku", "").strip()
            if (not figure["source"].startswith("https://") or figure["kind"] not in (0, 1, 2)
                    or not figure["n"].strip() or not reference or not figure["en"].strip()):
                raise ValueError(f"模型图名称、类别、出处或来源有误: {key} / {k}")
            files.append(figure["file"])
    if rows is not None:
        units = {u["fac"] + "/" + u["key"] if key == "hh" else u["k"]: u for u in rows}
        for k, figure in figures.items():
            if k not in units:
                raise ValueError(f"模型图没有对应的单位卡: {key} / {k}")
            units[k]["figure"] = figure
    copy_media(folder, out, files)
    return figures


def box_images(folder, out, key, catalog, figures):
    """Use the actual product code for a box. A unit photo is only a visual reference."""
    for k, card in catalog["cards"].items():
        figure = figures.get(k)
        if not figure:
            continue
        if figure["kind"] != 2:
            card["photo"] = figure["file"]
        elif figure["en"].casefold() == card["en"].casefold():
            # Show named groups only beside a component, never as the box itself.
            card["groupPhoto"] = {"file": figure["file"], "n": figure["n"]}
    path = folder / f"box-photos-{key}.json"
    if not path.is_file():
        return
    photos = json.loads(path.read_text(encoding="utf-8-sig"))
    boxes = {b["id"]: b for b in catalog["boxes"]}
    for product, photo in photos.items():
        b = boxes.get(product)
        if (not b or photo["sku"] not in [product, *b.get("codes", [])]
                or not photo["source"].startswith("https://")
                or photo["kind"] not in ("cover", "product", "ref")
                or (photo["kind"] == "ref" and not photo.get("subject", "").strip())):
            raise ValueError(f"盒装图片与商品编号、类别或来源不符: {key} / {product}")
        b["photo"] = photo
    copy_media(folder, out, [photo["file"] for photo in photos.values()])
