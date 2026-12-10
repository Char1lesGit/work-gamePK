# sprites_gen1 — Estructura de Sprites Pokémon Gen 1

## Categorías
- `01_static_base/` (`front/`, `back/`): Sprites completos estáticos `{id}_{nombre}_{vista}_static.png`.
- `02_parts_rig/` (`front/`, `back/`): Piezas divididas para rig `{id}_{nombre}_{vista}_parts.png` / `.json`.
- `03_idle_stand/` (`front/`, `back/`): Tiras de reposo animado estilo B2W2 `{id}_{nombre}_{vista}_idle_{N}f_96x96.png`.
- `04_attack_actions/` (`front|back` / `physical|special`): Tiras de ataque `{id}_{nombre}_{vista}_atk_{tipo}_{N}f_96x96.png`.

## Nota sobre GitHub
Las carpetas vacías incluyen un archivo `.gitkeep` para que Git conserve toda la estructura al hacer commit/push.
