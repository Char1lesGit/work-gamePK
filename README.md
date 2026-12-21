# Pokémon Gen 1 — Mundo 2.5D & Arena 2D (`work-gamePK`)

Juego web y estudio interactivo de **Pokémon Gen 1** en 2.5D/3D (Three.js + Canvas 2D), diseñado y probado para **iPad Pro M1 (Safari WebKit)**, **Gemini Canvas** y **GitHub Pages** (`pg1-studio-v193`).

- **Demo en vivo (GitHub Pages):** https://char1lesgit.github.io/work-gamePK/
- **Repositorio principal:** https://github.com/Char1lesGit/work-gamePK
- **Repositorio auxiliar de assets:** https://github.com/Char1lesGit/pokemon-gen1-assets

---

## Enfoque actual del proyecto

El desarrollo está concentrado en la **zona este — Arena 2D** dentro de `engine/world_25d_engine.js`, llevando el combate en tiempo real hacia una experiencia pulida en iPad Pro M1:

- **Balance de combate y rayos:** control de `tickInterval`, daño por tick, `maxTotalDmg`, `turnRate`, retardo de carga y choques de rayos (*Beam Clash* / *RasengHaki*).
- **Audio limpio e independiente:** 40 efectos SFX en `assets/sfx/` con cancelación real de loops asíncronos (`wantLoop`) y 151 gritos Pokémon dedicados en `CriesArena2d/` (incluyendo KO con caída de tono, sin `ko_faint` duplicado).
- **Sprites limpios sin contaminar el overworld:** el mapa de 8 direcciones ya validado (`_pmdDirMap`) se trata como **solo lectura** para impedir que frames de caminata o `idle` entren en `attack`, `special_attack` o `hurt`.
- **Entrega dual en cada iteración:** actualización del preview en Canvas (`index_canvas.html`) y paquete `.zip` listo para subir a GitHub (`work_gamePK_github_vXXX.zip`).

---

## Zonas del mundo

| Zona | Modo y cámara | Rol actual |
| :--- | :--- | :--- |
| **Pueblo Paleta** | Overworld 2.5D (cámara baja) | Zona base con los 151 Pokémon en 8 direcciones (`_pmdDirMap` bloqueado en solo lectura) |
| **Bosque** | Overworld 2.5D (cámara baja) | Combate por turnos |
| **Lago Cristal** | Overworld 2.5D (cámara baja) | Santuario libre para dejar Pokémon sueltos con más opciones de interacción |
| **Zona este — Arena 2D** | Combate en tiempo real | **Foco activo de desarrollo** (ataques, choques de rayos, balance, VFX y audio) |

---

## Estructura actual (`v193`)

```text
work-gamePK/
├── .nojekyll
├── index.html                    # Entrada principal, UI, Mundo 3D y controles táctiles
├── sw.js                         # Service Worker PWA (pg1-studio-v193, cache-first para MP3)
├── README.md
├── assets/
│   └── sfx/                      # 40 SFX MP3 + sfx_manifest.json
├── CriesArena2d/                 # 151 gritos MP3 (001.mp3 - 151.mp3) + README.md
├── data/                         # 9 módulos de datos del mundo y animaciones
│   ├── essentials_anims.js       # Animaciones base de combates e inspectores
│   ├── essentials_sprites.js     # Atlas base64 de partículas y efectos
│   ├── farm_assets_25d.js
│   ├── farm_shadows_25d.js
│   ├── forest_asuris_assets.js
│   ├── gen1_overworld_sprites.js
│   ├── pallet_new_map.js
│   ├── pk_world_props_data.js
│   └── poke_rigs_data.js
├── engine/                       # 13 scripts del motor 2.5D, audio y soporte
│   ├── world_25d_engine.js       # Motor principal del mundo y Arena 2D (_pmdDirMap solo lectura)
│   ├── sfx_engine.js             # Motor SFX con gestión de loops (wantLoop)
│   ├── CriesArena2d.js           # Gritos dedicados y 16 presets de KO para Arena 2D
│   ├── building_perspectives.js
│   ├── collision_pipeline.js
│   ├── essentials_renderer.js
│   ├── pmdcollab_loader.js
│   ├── multi_sprite_gba.js
│   ├── nano_banana_anim.js
│   ├── pg1_idle_patch.js
│   ├── cloud_save_supabase.js    # Guardado en nube opcional (Supabase)
│   ├── Cloud_Save_Supabase.js
│   └── backup_arena2d_camera_v183.js
└── docs/                         # Especificaciones técnicas
    ├── BUILDING_PERSPECTIVES_SPEC.md
    ├── FEATURE_MAP.md
    ├── PAPER_DIORAMA_ARCHITECTURE.md
    ├── WEATHER_RAIN_PUDDLES_SPEC.md
    └── supabase_setup.sql
```

---

## Estado de QA y auditoría de sprites Gen 1

- **Cobertura:** `158` entradas de `metadata.json` (`151/151` Pokémon únicos de Gen 1).
- **Integridad de 8 direcciones:** `overworld_modified: false` y `0` fugas hacia `attack`, `special_attack` o `hurt`.
  - Caso especial: **`#048 Venonat`** almacena sus 15 frames de 8 direcciones dentro de `attack`, por lo que quedaron excluidos y protegidos.
- **Limpieza visual verificada (herramienta auxiliar `arena2d_sprite_cell_studio.html`):**
  - **20 celdas** confirmadas por revisión manual excluidas en `#003`, `#004`, `#007`, `#008`, `#048`, `#063` y `#094`.
  - **Nuevos textos/fragmentos detectados en categorías de combate:** `#002 Ivysaur` (`special_attack[0]`), `#081 Magnemite` (`attack[0]`), `#093 Haunter` (`attack[2]`), `#124 Jynx` (`hurt[1]`) y `#143 Snorlax` (`attack[5, 16]`).
  - **Pendientes en el paquete fuente:** faltan los PNG de **`#006 Charizard`**, **`#038 Ninetales`** y **`#131 Lapras`**.
  - **Duplicados detectados:** `722` grupos MD5 (`817` celdas redundantes) documentados para optimización futura.

---

## Despliegue desde iPad Pro (GitHub Web UI)

1. Subir los archivos actualizados respetando las carpetas (`engine/`, `data/`, `assets/sfx/`, `CriesArena2d/`, `docs/`).
2. Al subir MP3s en `CriesArena2d/` desde la interfaz web de GitHub, **dividir la carga en lotes de menos de 100 archivos** (por ejemplo `001–080` y `081–151`).
3. Incrementar el identificador de caché en `sw.js` (`CACHE = "pg1-studio-vXXX"`) en cada publicación para forzar la actualización en Safari.

---

## Flujo de trabajo y estándares

- **Doble creación verificada:** cada cambio pasa por una pasada de desarrollo y una segunda pasada adversaria de pruebas antes de empaquetar.
- **Auditoría de sprites (`sprite-slicing-qa`):** nunca se borran celdas sin conservar su índice y motivo en los registros de revisión, ni se altera `_pmdDirMap`.
- **Respaldo continuo:** las versiones clave y los reportes de QA se respaldan en la carpeta del proyecto en Google Drive.
