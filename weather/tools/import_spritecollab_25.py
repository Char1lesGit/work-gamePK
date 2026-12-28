#!/usr/bin/env python3
"""
Importa y reemplaza físicamente los 25 Pokémon oficiales PMD SpriteCollab
(0121-0144 desde Archive 6.zip + 0151 desde 0151.zip) dentro de pmd_spriteAnim/
y actualiza únicamente sus entradas en _pmdDirMap (engine/world_25d_engine.js).

Solo forma base normal (sin Shiny 0000/0001 ni subcarpetas 0001-0004).
Animaciones núcleo: Walk->movement, Idle->idle, Attack->attack,
                    Shoot->special_attack, Hurt->hurt, Sleep->sleep
Conserva sombras oficiales (-Shadow.png) y metadatos AnimData.xml.
"""
import io
import json
import re
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path
from PIL import Image

REPO = Path(__file__).resolve().parent.parent
PMD_DIR = REPO / "pmd_spriteAnim"
ENGINE = REPO / "engine" / "world_25d_engine.js"

ZIPS = [
    Path("/working_dir/c_69597272fedf487e/user_uploaded_files/ttl=63d/user_uploaded/Archive 6.zip"),
    Path("/working_dir/c_69597272fedf487e/user_uploaded_files/ttl=63d/user_uploaded/0151.zip"),
]

# Mapeo SpriteCollab -> categoría estándar del motor
CORE_ANIMS = [
    ("Walk", "movement"),
    ("Idle", "idle"),
    ("Attack", "attack"),
    ("Shoot", "special_attack"),
    ("Hurt", "hurt"),
    ("Sleep", "sleep"),
]

# Orden canónico oficial de filas en PMD SpriteCollab (8 filas)
SC_DIRS = ["S", "SE", "E", "NE", "N", "NW", "W", "SW"]


def parse_anim_data(xml_bytes: bytes):
    root = ET.fromstring(xml_bytes)
    shadow_size = int(root.findtext("ShadowSize", "1") or "1")
    anims = {}
    for el in root.findall("./Anims/Anim"):
        name = el.findtext("Name", "").strip()
        if not name:
            continue
        copy_of = el.findtext("CopyOf", "").strip()
        fw = el.findtext("FrameWidth")
        fh = el.findtext("FrameHeight")
        rush = el.findtext("RushFrame")
        hit = el.findtext("HitFrame")
        ret = el.findtext("ReturnFrame")
        durs = [int(d.text) for d in el.findall("./Durations/Duration") if d.text and d.text.strip().isdigit()]
        anims[name] = {
            "copy_of": copy_of or None,
            "cell_w": int(fw) if fw else None,
            "cell_h": int(fh) if fh else None,
            "rush_frame": int(rush) if rush is not None else None,
            "hit_frame": int(hit) if hit is not None else None,
            "return_frame": int(ret) if ret is not None else None,
            "durations": durs,
        }
    return shadow_size, anims


def resolve_anim(anims: dict, target_name: str):
    seen = set()
    cur = target_name
    while cur in anims and cur not in seen:
        seen.add(cur)
        info = anims[cur]
        if info["copy_of"]:
            cur = info["copy_of"]
        else:
            return cur, info
    return None, None


def load_sc_packages():
    packages = {}
    for zp in ZIPS:
        with zipfile.ZipFile(zp, "r") as zf:
            names = [n for n in zf.namelist() if not n.startswith("__MACOSX")]
            # Detectar carpetas raíz de 4 dígitos
            roots = sorted({n.split("/")[0] for n in names if "/" in n and re.fullmatch(r"\d{4}", n.split("/")[0])})
            for r in roots:
                dex = int(r)
                xml_key = f"{r}/AnimData.xml"
                if xml_key not in names:
                    continue
                files = {}
                for n in names:
                    parts = n.split("/")
                    # Solo nivel base (0121/Walk-Anim.png), sin subcarpetas Shiny/formas
                    if len(parts) == 2 and parts[0] == r and parts[1]:
                        files[parts[1]] = zf.read(n)
                packages[dex] = {"root": r, "xml": files.get("AnimData.xml"), "files": files, "zip": zp.name}
    return packages


def flatten_strip(img: Image.Image, cw: int, ch: int):
    """Conserva la cuadrícula 2D compacta (cols x rows) para iPad WebGL (ancho <= 2048px)."""
    cols = max(1, img.width // cw)
    rows = max(1, img.height // ch)
    grid = Image.new("RGBA", (cols * cw, rows * ch), (0, 0, 0, 0))
    grid.paste(img.crop((0, 0, cols * cw, rows * ch)), (0, 0))
    return grid, cols, rows


def build_atlas_and_meta(pkg: dict, out_png: Path, shadow_dir: Path, dex: int):
    shadow_size, anims = parse_anim_data(pkg["xml"])
    files = pkg["files"]
    strips = []
    categories = {}
    dir_entry = None
    total_frames = 0
    max_w = 1
    y_cursor = 0

    for sc_name, cat_name in CORE_ANIMS:
        res_name, info = resolve_anim(anims, sc_name)
        if not info or not info["cell_w"] or not info["cell_h"]:
            # Fallback para Shoot -> Charge si no existe Shoot
            if sc_name == "Shoot":
                res_name, info = resolve_anim(anims, "Charge")
            if not info or not info["cell_w"] or not info["cell_h"]:
                continue

        png_key = f"{res_name}-Anim.png"
        if png_key not in files:
            continue
        im = Image.open(io.BytesIO(files[png_key])).convert("RGBA")
        cw, ch = info["cell_w"], info["cell_h"]
        strip, cols, rows = flatten_strip(im, cw, ch)
        count = cols * rows
        strips.append((y_cursor, strip))
        max_w = max(max_w, strip.width)

        # Guardar sombra oficial si existe
        sh_key = f"{res_name}-Shadow.png"
        sh_rel = None
        if sh_key in files:
            shadow_dir.mkdir(parents=True, exist_ok=True)
            sh_im = Image.open(io.BytesIO(files[sh_key])).convert("RGBA")
            sh_strip, _, _ = flatten_strip(sh_im, cw, ch)
            sh_file = shadow_dir / f"{dex:03d}_{cat_name}_shadow.png"
            sh_strip.save(sh_file, optimize=True)
            sh_rel = f"shadows/{sh_file.name}"

        cat_obj = {
            "raw_labels": [f"SpriteCollab:{res_name}"],
            "x": 0,
            "y": y_cursor,
            "cell_w": cw,
            "cell_h": ch,
            "gap": 0,
            "cols": cols,
            "rows": rows,
            "count": count,
            "dir_rows": rows,
            "frames_per_dir": cols,
            "durations": info["durations"][:cols] if info["durations"] else [8] * cols,
        }
        if info["rush_frame"] is not None:
            cat_obj["rush_frame"] = info["rush_frame"]
        if info["hit_frame"] is not None:
            cat_obj["hit_frame"] = info["hit_frame"]
        if info["return_frame"] is not None:
            cat_obj["return_frame"] = info["return_frame"]
        if sh_rel:
            cat_obj["shadow_file"] = sh_rel

        categories[cat_name] = cat_obj
        total_frames += count
        y_cursor += rows * ch

        if cat_name == "movement" and rows == 8:
            dmap = {dname: [ri * cols, cols, 0] for ri, dname in enumerate(SC_DIRS)}
            dir_entry = {"c": "movement", "d": dmap}

    if not strips or not dir_entry:
        raise RuntimeError(f"Dex #{dex}: faltan animaciones núcleo o Walk de 8 filas")

    # Empaquetado 2 columnas si la altura supera 3800px (garantiza <= 4096x4096 en iPad WebGL)
    if y_cursor > 3800:
        col_x = 0
        col_y = 0
        col_w = 0
        atlas_w = 0
        atlas_h = 0
        placed = []
        cat_keys = list(categories.keys())
        for (_, st), ck in zip(strips, cat_keys):
            if col_y > 0 and col_y + st.height > 3600:
                col_x += col_w
                col_y = 0
                col_w = 0
            placed.append((col_x, col_y, st))
            categories[ck]["x"] = col_x
            categories[ck]["y"] = col_y
            col_y += st.height
            col_w = max(col_w, st.width)
            atlas_w = max(atlas_w, col_x + col_w)
            atlas_h = max(atlas_h, col_y)
        atlas = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))
        for px0, py0, st in placed:
            atlas.paste(st, (px0, py0))
    else:
        atlas = Image.new("RGBA", (max_w, y_cursor), (0, 0, 0, 0))
        for y0, st in strips:
            atlas.paste(st, (0, y0))
    atlas.save(out_png, optimize=True)

    return {
        "sheet_size": [atlas.width, atlas.height],
        "total_frames": total_frames,
        "categories": categories,
        "dirs": dir_entry,
        "shadow_size": shadow_size,
        "source_format": "PMD_SpriteCollab",
    }


def main():
    packages = load_sc_packages()
    print(f"Paquetes SpriteCollab cargados: {len(packages)} ({sorted(packages.keys())})")

    updated_dir_entries = {}
    replaced_files = 0
    touched_metas = 0

    for meta_path in sorted(PMD_DIR.glob("*/metadata.json")):
        folder = meta_path.parent
        meta = json.loads(meta_path.read_text(encoding="utf-8"))
        changed = False
        for pk in meta.get("pokemon", []):
            dex = pk.get("dex")
            if dex not in packages:
                continue
            pkg = packages[dex]
            out_png = folder / pk["file"]
            shadow_dir = folder / "shadows"
            info = build_atlas_and_meta(pkg, out_png, shadow_dir, dex)

            pk["sheet_size"] = info["sheet_size"]
            pk["total_frames"] = info["total_frames"]
            pk["categories"] = info["categories"]
            pk["dirs"] = info["dirs"]
            pk["shadow_size"] = info["shadow_size"]
            pk["source_format"] = info["source_format"]
            pk["detected_texts"] = sorted(info["categories"].keys())

            gender = pk.get("gender", "neutral")
            if gender != "neutral":
                updated_dir_entries[f"{dex}_{gender}"] = info["dirs"]
            updated_dir_entries[str(dex)] = info["dirs"]

            replaced_files += 1
            changed = True
            cats_str = ",".join(info["categories"].keys())
            print(f"  OK #{dex:03d} {pk['name']:<12} ({gender:<7}) -> {out_png.name} {info['sheet_size']} [{cats_str}]")

        if changed:
            meta_path.write_text(json.dumps(meta, indent=2, ensure_ascii=False), encoding="utf-8")
            touched_metas += 1

    # Actualizar ÚNICAMENTE las entradas de estos 25 Pokémon en _pmdDirMap
    eng_text = ENGINE.read_text(encoding="utf-8")
    m = re.search(r"(_pmdDirMap:\s*)(\{.*\})(,\s*\n\s*_pmdManifestPromise)", eng_text)
    if not m:
        raise RuntimeError("No se encontró _pmdDirMap en engine/world_25d_engine.js")
    dir_map = json.loads(m.group(2))
    updated_keys = 0
    for k, v in updated_dir_entries.items():
        dir_map[k] = v
        updated_keys += 1
    new_json = json.dumps(dir_map, separators=(",", ":"), ensure_ascii=False)
    eng_text = eng_text[:m.start(2)] + new_json + eng_text[m.end(2):]
    ENGINE.write_text(eng_text, encoding="utf-8")

    print(f"\nCompletado: {replaced_files} hojas reemplazadas en {touched_metas} metadata.json")
    print(f"_pmdDirMap actualizado en {updated_keys} claves (resto intacto, total claves={len(dir_map)})")


if __name__ == "__main__":
    main()
