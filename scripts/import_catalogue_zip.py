#!/usr/bin/env python3
"""Import catalogue images from ZIP files uploaded to uploads/catalogue/."""
from pathlib import Path
from zipfile import ZipFile
import json
import re

ROOT = Path(__file__).resolve().parents[1]
UPLOADS = ROOT / "uploads" / "catalogue"
DEST = ROOT / "img" / "catalogue"
MANIFEST = ROOT / "js" / "catalogue-extra.js"

CATEGORIES = {
    "single-doors-plain-panel": ("plain", "SP"),
    "single-doors-carved-designer": ("carved", "SD"),
    "single-doors-god-designs": ("god", "SG"),
    "double-doors": ("double", "DD"),
    "plank-doors": ("plank", "PD"),
}

# Accept both the canonical folder names and the numbered folder labels used
# in Door_Images.zip (for example, "1 Single Doors - Plain Panel").
CATEGORY_ALIASES = {
    "single-doors-plain-panel": "single-doors-plain-panel",
    "1-single-doors-plain-panel": "single-doors-plain-panel",
    "single-doors-carved-designer": "single-doors-carved-designer",
    "2-single-doors-carved-and-designer": "single-doors-carved-designer",
    "single-doors-god-designs": "single-doors-god-designs",
    "3-single-doors-god-designs": "single-doors-god-designs",
    "double-doors": "double-doors",
    "4-double-doors": "double-doors",
    "plank-doors": "plank-doors",
    "5-plank-doors": "plank-doors",
}

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".avif"}

# Product folders uploaded directly through GitHub's web uploader. These retain
# the image paths referenced by products.json (images/<folder>/<filename>).
PRODUCT_CATEGORIES = {
    "pvc-doors": "PVC Doors with Frame",
    "fiber-window-sets": "Fiber Window Sets (FRB)",
    "fiber-windows": "Fiber Windows (FRB)",
    "sagwan-doors": "Sagwan Doors",
    "cnc-sagwan-doors": "CNC Sagwan Doors",
    "membrane-glass-doors": "Membrane Glass Doors",
    "membrane-jali-doors": "Membrane Double Jali Doors",
    "plywood": "Plywood",
}

def product_name(folder, stem):
    words = stem.replace("_", "-").split("-")
    if folder == "pvc-doors" and words and words[0].lower() == "jains":
        words = ["Jain's"] + words[1:]
    if folder == "pvc-doors" and words and words[0].lower() == "greenply":
        return " ".join(w.capitalize() if not re.fullmatch(r"\\d+", w) else w for w in words)
    out = []
    i = 0
    while i < len(words):
        word = words[i]
        if word.lower() in {"d", "pd"} and i + 1 < len(words) and words[i + 1].isdigit():
            out.append(word.upper() + "-" + words[i + 1])
            i += 2
            continue
        if word.lower() in {"wb", "bwp", "cnc", "frb"}:
            out.append(word.upper())
        elif word.isdigit():
            out.append(word)
        else:
            out.append(word.capitalize())
        i += 1
    return " ".join(out)


def safe_name(name):
    return Path(name).name


def normalize_folder(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def main():
    archives = sorted(UPLOADS.glob("*.zip"))
    if not archives:
        print("No ZIP found; checking extracted category folders instead.")

    imported = 0

    # Also accept images uploaded directly as extracted category folders.
    # GitHub's web uploader commonly expands ZIP contents into these folders.
    for folder in sorted(p for p in UPLOADS.iterdir() if p.is_dir()):
        category = CATEGORY_ALIASES.get(normalize_folder(folder.name))
        if not category:
            continue
        target_dir = DEST / category
        target_dir.mkdir(parents=True, exist_ok=True)
        for source in sorted(folder.rglob("*")):
            if not source.is_file() or source.suffix.lower() not in IMAGE_EXTS:
                continue
            if source.name.startswith("."):
                continue
            (target_dir / safe_name(source.name)).write_bytes(source.read_bytes())
            imported += 1

    for archive in archives:
        print(f"Importing {archive.name}")
        with ZipFile(archive) as zf:
            for info in zf.infolist():
                if info.is_dir():
                    continue
                parts = Path(info.filename.replace("\\", "/")).parts
                category = None
                for part in parts[:-1]:
                    category = CATEGORY_ALIASES.get(normalize_folder(part))
                    if category:
                        break
                ext = Path(info.filename).suffix.lower()
                if not category or ext not in IMAGE_EXTS:
                    continue
                filename = safe_name(info.filename)
                if not filename or filename.startswith("."):
                    continue
                target_dir = DEST / category
                target_dir.mkdir(parents=True, exist_ok=True)
                (target_dir / filename).write_bytes(zf.read(info))
                imported += 1

    # Copy new product-category folders uploaded directly to uploads/catalogue/
    # into /images so the exact paths in products.json resolve on the website.
    direct_product_folders = []
    for folder in sorted(p for p in UPLOADS.iterdir() if p.is_dir()):
        slug = normalize_folder(folder.name)
        if slug not in PRODUCT_CATEGORIES:
            continue
        direct_product_folders.append((slug, folder))
        target_root = ROOT / "images" / slug
        for source in sorted(folder.rglob("*")):
            if not source.is_file() or source.suffix.lower() not in IMAGE_EXTS or source.name.startswith("."):
                continue
            relative = source.relative_to(folder)
            target = target_root / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(source.read_bytes())
            imported += 1

    # New-style catalogue archives keep products.json and image paths
    # exactly as supplied (for example images/pvc-doors/design.jpg).
    for archive in archives:
        with ZipFile(archive) as zf:
            names = set(zf.namelist())
            if "products.json" not in names:
                continue
            products = json.loads(zf.read("products.json").decode("utf-8"))
            (ROOT / "products.json").write_text(
                json.dumps(products, ensure_ascii=False, indent=2) + "\n",
                encoding="utf-8",
            )
            for info in zf.infolist():
                rel = info.filename.replace("\\", "/")
                if info.is_dir() or not rel.startswith("images/"):
                    continue
                target = (ROOT / rel).resolve()
                if ROOT.resolve() not in target.parents:
                    continue
                if target.suffix.lower() not in IMAGE_EXTS:
                    continue
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(zf.read(info))
                imported += 1

    # Repair a literal escaped newline left by older importer versions.
    product_manifest = ROOT / "products.json"
    if product_manifest.exists():
        current = product_manifest.read_text(encoding="utf-8")
        if current.endswith("\\\\n"):
            product_manifest.write_text(current[:-2] + "\n", encoding="utf-8")

    # If the uploader expanded the ZIP into folders and omitted products.json,
    # build the same manifest from those uploaded image files.
    product_manifest = ROOT / "products.json"
    if not product_manifest.exists() and direct_product_folders:
        products = []
        for slug, folder in direct_product_folders:
            for path in sorted(folder.rglob("*")):
                if not path.is_file() or path.suffix.lower() not in IMAGE_EXTS or path.name.startswith("."):
                    continue
                rel = path.relative_to(folder).as_posix()
                stem = path.stem
                products.append({
                    "category": PRODUCT_CATEGORIES[slug],
                    "name": product_name(slug, stem),
                    "image": f"images/{slug}/{rel}",
                })
        product_manifest.write_text(json.dumps(products, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Generated products.json with {len(products)} products from uploaded folders.")

    items = []
    for folder, (family, prefix) in CATEGORIES.items():
        directory = DEST / folder
        if not directory.exists():
            continue
        files = sorted(
            (p for p in directory.iterdir() if p.is_file() and p.suffix.lower() in IMAGE_EXTS),
            key=lambda p: p.name.lower(),
        )
        for index, path in enumerate(files, 1):
            match = re.search(r"(\d+)", path.stem)
            number = match.group(1).zfill(2) if match else str(index).zfill(2)
            code = f"{prefix}-{number}"
            items.append({
                "c": code,
                "g": family,
                "n": path.stem,
                "d": "",
                "img": f"img/catalogue/{folder}/{path.name}",
            })

    MANIFEST.write_text(
        "// Generated by scripts/import_catalogue_zip.py. Do not edit by hand.\n"
        "window.CW_EXTRA_ITEMS = " + json.dumps(items, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
    )
    print(f"Imported {imported} image files.")
    print(f"Catalogue manifest generated with {len(items)} images.")
    if not items:
        print("WARNING: No images found. Ensure the ZIP contains the five named category folders.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
