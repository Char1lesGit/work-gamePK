#!/usr/bin/env python3
"""
Descarga y cataloga animaciones de PMDCollab/SpriteCollab (CC BY-NC 4.0)
para Arena 2D en work-gamePK (por defecto Gen 1: 0001-0151).

Uso en tu computadora (requiere internet):
  python3 tools/fetch_spritecollab_arena2d.py
  python3 tools/fetch_spritecollab_arena2d.py --dex 25,131,6,150
  python3 tools/fetch_spritecollab_arena2d.py --all-gen1

Genera:
  assets/spritecollab/<dex4>/<Action>-Anim.png
  assets/spritecollab/<dex4>/<Action>-Offsets.png
  assets/spritecollab/<dex4>/<Action>-Shadow.png
  assets/spritecollab/<dex4>/AnimData.xml
  assets/spritecollab/manifest_arena2d.json  (índice listo para cargar en Arena 2D)
"""
import argparse
import json
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

BASE = "https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/sprite"
ACTIONS = [
    "Idle", "Walk", "Attack", "Charge", "Double", "Swing",
    "Shoot", "Strike", "Hop", "Hurt", "Cringe", "Faint",
    "Sleep", "Rotate",
]
# Orden fijo de SpriteCollab (SpriteBot Constants.DIRECTIONS) para hojas de 8 filas:
DIRS_8 = ["S", "SE", "E", "NE", "N", "NW", "W", "SW"]


def download(url: str, dest: Path) -> bool:
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "work-gamePK-spritecollab-fetcher/1.0"})
        with urllib.request.urlopen(req, timeout=20) as resp:
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(resp.read())
            return True
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return False
        raise


def parse_anim_xml(xml_path: Path):
    root = ET.parse(xml_path).getroot()
    out = {}
    anims_el = root.find("Anims")
    if anims_el is None:
        return out
    for a in anims_el.findall("Anim"):
        name = (a.findtext("Name") or "").strip()
        if not name:
            continue
        copy_of = (a.findtext("CopyOf") or "").strip()
        if copy_of:
            out[name] = {"copyOf": copy_of}
            continue
        fw = int(a.findtext("FrameWidth") or 0)
        fh = int(a.findtext("FrameHeight") or 0)
        durs = [int(d.text or 4) for d in a.findall("./Durations/Duration")]
        hit_f = a.findtext("HitFrame")
        rush_f = a.findtext("RushFrame")
        ret_f = a.findtext("ReturnFrame")
        out[name] = {
            "frameW": fw,
            "frameH": fh,
            "frames": len(durs),
            "durations": durs,
            "hitFrame": int(hit_f) if hit_f is not None else None,
            "rushFrame": int(rush_f) if rush_f is not None else None,
            "returnFrame": int(ret_f) if ret_f is not None else None,
        }
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dex", help="Lista de Dex separados por coma (ej: 25,131,6)")
    ap.add_argument("--all-gen1", action="store_true", help="Descargar 0001-0151 completo")
    ap.add_argument("--out", default="assets/spritecollab", help="Carpeta de salida")
    args = ap.parse_args()

    if args.dex:
        dex_list = [int(x.strip()) for x in args.dex.split(",") if x.strip()]
    else:
        dex_list = list(range(1, 152))

    out_root = Path(args.out)
    out_root.mkdir(parents=True, exist_ok=True)
    manifest = {"source": "PMDCollab/SpriteCollab (CC BY-NC 4.0)", "dirs8": DIRS_8, "pokemon": {}}

    for dex in dex_list:
        d4 = f"{dex:04d}"
        folder = out_root / d4
        xml_path = folder / "AnimData.xml"
        if not xml_path.exists():
            ok = download(f"{BASE}/{d4}/AnimData.xml", xml_path)
            if not ok:
                print(f"[SKIP] {d4}: sin AnimData.xml")
                continue
        anims = parse_anim_xml(xml_path)
        downloaded = []
        for act in ACTIONS:
            if act not in anims or "copyOf" in anims[act]:
                continue
            for suf in ("-Anim.png", "-Offsets.png", "-Shadow.png"):
                dest = folder / f"{act}{suf}"
                if not dest.exists():
                    download(f"{BASE}/{d4}/{act}{suf}", dest)
            if (folder / f"{act}-Anim.png").exists():
                downloaded.append(act)
        manifest["pokemon"][str(dex)] = {"dex4": d4, "available": downloaded, "anims": anims}
        print(f"[OK] {d4}: {len(downloaded)} animaciones ({', '.join(downloaded)})")

    m_path = out_root / "manifest_arena2d.json"
    m_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nManifest guardado en {m_path} ({len(manifest['pokemon'])} Pokémon)")


if __name__ == "__main__":
    main()
