#!/usr/bin/env python3
"""
Genera el catálogo compacto de animaciones PMDCollab/SpriteCollab (80 estados)
a partir de tracker.json para Overworld y Arena 2D en work-gamePK.

Uso:
  python3 tools/build_pmd_tracker_catalog.py --tracker /ruta/a/tracker.json
"""
import argparse
import json
from pathlib import Path

# Orden oficial fijo de direcciones de SpriteCollab (SpriteBot Constants.DIRECTIONS)
DIRS_8 = ["S", "SE", "E", "NE", "N", "NW", "W", "SW"]

# Definición completa y canónica de los 80 estados de PMDCollab -> categorías semánticas
STATE_GROUPS = {
    "idle": {
        "label": "Reposo",
        "anims": ["Idle"],
        "fallbacks": ["Idle", "Walk", "Pose", "Sit"],
    },
    "walk": {
        "label": "Caminar",
        "anims": ["Walk", "CarefulWalk"],
        "fallbacks": ["Walk", "CarefulWalk", "Idle", "Hover", "Float"],
    },
    "attack": {
        "label": "Atacar",
        "anims": [
            "Attack", "Strike", "Swing", "Double", "QuickStrike",
            "MultiStrike", "MultiScratch", "Scratch", "Bite", "Jab",
            "Punch", "Kick", "Uppercut", "Chop", "Slice", "Slam",
            "Slap", "Lick", "Stomp", "TailWhip", "LeapForth", "Head",
        ],
        "fallbacks": ["Attack", "Strike", "Swing", "Double", "QuickStrike", "Walk", "Idle"],
    },
    "special_attack": {
        "label": "Ataque especial",
        "anims": [
            "SpAttack", "Shoot", "Charge", "Twirl", "Shock", "Emit",
            "Gas", "Swell", "Sound", "Sing", "Appeal", "Rumble",
            "Ricochet", "RearUp", "Hover", "Withdraw", "Dance",
            "FlapAround", "Shake", "Rotate", "DigIn", "DigOut", "Special0", "Special1", "Special2", "Special3",
        ],
        "fallbacks": ["SpAttack", "Shoot", "Charge", "Twirl", "Attack", "Strike", "Idle"],
    },
    "hurt": {
        "label": "Daño (Hurt)",
        "anims": ["Hurt", "Pain", "Injured", "Cringe", "LostBalance", "Trip", "Tumble", "TumbleBack", "HitGround", "Faint", "Fainted"],
        "fallbacks": ["Hurt", "Pain", "Injured", "Cringe", "LostBalance", "Faint", "Fainted", "Idle"],
    },
    "sleep": {
        "label": "Dormir (Sleep)",
        "anims": ["Sleep", "EventSleep", "Laying", "Sink", "Yawn"],
        "fallbacks": ["Sleep", "EventSleep", "Laying", "Yawn", "Idle"],
    },
    "emote": {
        "label": "Emociones / Escenas",
        "anims": ["Wake", "Eat", "Pose", "Pull", "Float", "DeepBreath", "Nod", "Sit", "LookUp", "Hop"],
        "fallbacks": ["Pose", "Hop", "Nod", "Idle", "Walk"],
    },
}

# Mapa plano: nombre exacto de animación PMDCollab -> clave normalizada snake_case y grupo
def to_snake(name: str) -> str:
    out = []
    for i, ch in enumerate(name):
        if ch.isupper() and i > 0 and (name[i - 1].islower() or (i + 1 < len(name) and name[i + 1].islower())):
            out.append("_")
        out.append(ch.lower())
    return "".join(out)


def resolve_species_anims(entry: dict) -> tuple[list[str], str, int]:
    """
    Devuelve (lista ordenada de animaciones disponibles, subgroup usado, sprite_complete).
    En tracker.json, 22 Pokémon de Gen 1 tienen flags True dentro de un subgrupo Cutscene
    mientras el nodo raíz lista los mismos nombres con False. Aquí fusionamos ambos.
    """
    names_set = set()
    root_sf = entry.get("sprite_files") or {}
    root_true = [k for k, v in root_sf.items() if v]
    used_sub = ""
    if root_true:
        names_set.update(root_true)
    else:
        # Buscar subgrupo con animaciones confirmadas (preferir Cutscene / 0000)
        sgs = entry.get("subgroups") or {}
        best_sub = None
        best_list = []
        for sk, sv in sgs.items():
            if not isinstance(sv, dict):
                continue
            ssf = sv.get("sprite_files") or {}
            tlist = [k for k, v in ssf.items() if v]
            if not tlist:
                continue
            if sv.get("name") == "Cutscene" and len(tlist) >= len(best_list):
                best_sub, best_list = sk, tlist
            elif best_sub is None or len(tlist) > len(best_list):
                best_sub, best_list = sk, tlist
        if best_list:
            names_set.update(best_list)
            used_sub = best_sub or ""
        # También preservar claves declaradas en root (p.ej. para fallback a AnimData.xml)
        names_set.update(root_sf.keys())

    # Garantizar orden estable
    ordered = sorted(names_set)
    return ordered, used_sub, int(entry.get("sprite_complete") or 0)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--tracker", required=True, help="Ruta a tracker.json de PMDCollab/SpriteCollab")
    ap.add_argument("--out-dir", default="data", help="Carpeta de salida (default: data)")
    args = ap.parse_args()

    tracker = json.loads(Path(args.tracker).read_text(encoding="utf-8"))
    all_anim_names = set()
    gen1 = {}

    for k, v in tracker.items():
        if not isinstance(v, dict):
            continue
        sf = v.get("sprite_files") or {}
        for ak, av in sf.items():
            if av:
                all_anim_names.add(ak)
        if k.isdigit() and 1 <= int(k) <= 151:
            dex = int(k)
            anims, sub_used, complete = resolve_species_anims(v)
            all_anim_names.update(anims)
            gen1[str(dex)] = {
                "dex4": k,
                "name": v.get("name", f"#{dex}"),
                "c": complete,
                "sub": sub_used,
                "a": anims,
            }

    all_sorted = sorted(all_anim_names)
    alias_to_pmd = {
        "movement": "Walk",
        "walk": "Walk",
        "caminar": "Walk",
        "idle": "Idle",
        "reposo": "Idle",
        "attack": "Attack",
        "atacar": "Attack",
        "special_attack": "SpAttack",
        "ataque_especial": "SpAttack",
        "hurt": "Hurt",
        "danio": "Hurt",
        "daño": "Hurt",
        "sleep": "Sleep",
        "dormir": "Sleep",
    }
    for an in all_sorted:
        alias_to_pmd[an.lower()] = an
        alias_to_pmd[to_snake(an)] = an

    anim_meta = {}
    for an in all_sorted:
        grp = "emote"
        for gkey, gval in STATE_GROUPS.items():
            if an in gval["anims"]:
                grp = gkey
                break
        anim_meta[an] = {"key": to_snake(an), "group": grp}

    payload = {
        "source": "PMDCollab/SpriteCollab tracker.json (CC BY-NC 4.0)",
        "dirs8": DIRS_8,
        "totalDexInTracker": len(tracker),
        "totalAnimations": len(all_sorted),
        "animations": all_sorted,
        "animMeta": anim_meta,
        "stateGroups": STATE_GROUPS,
        "aliases": alias_to_pmd,
        "gen1Count": len(gen1),
        "gen1": gen1,
    }

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    json_path = out_dir / "pmd_tracker_gen1.json"
    json_path.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    js_path = out_dir / "pmd_tracker_catalog.js"
    js_content = (
        "/* Catálogo compacto PMDCollab/SpriteCollab (80 animaciones, Gen 1 151/151) — generado por tools/build_pmd_tracker_catalog.py */\n"
        "(function (global) {\n"
        '  "use strict";\n'
        "  global.PG1_PMD_TRACKER = "
        + json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
        + ";\n"
        "})(typeof window !== 'undefined' ? window : globalThis);\n"
    )
    js_path.write_text(js_content, encoding="utf-8")
    print(f"[OK] {json_path} ({json_path.stat().st_size} bytes)")
    print(f"[OK] {js_path} ({js_path.stat().st_size} bytes)")
    print(f"[OK] Total animaciones definidas: {len(all_sorted)} | Gen 1: {len(gen1)}/151")


if __name__ == "__main__":
    main()
