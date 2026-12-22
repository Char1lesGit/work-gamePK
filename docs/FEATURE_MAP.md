# Feature Map — Pokémon Gen 1 Studio 3D & VFX

Mapa rápido para localizar cualquier módulo, función, elemento DOM o prueba automática sin leer todo el código.

## 1. Módulos del Repositorio
| Archivo | Responsabilidad |
|---|---|
| `index.html` | UI principal, Mundo 3D (Three.js), Combate, Inspectores, Micrófono/Anotación y Dev Glass |
| `engine/essentials_renderer.js` | `renderEssentialsLayerPass` + `drawGen1EssentialsCanvasFrame` (motor unificado Batalla + Inspector 2) |
| `engine/world_25d_engine.js` | Motor 3D/2.5D principal y zona este Arena 2D (combate en tiempo real) |
| `engine/sfx_engine.js` | Motor de efectos de sonido (`assets/sfx/`, 40/43 MP3) |
| `engine/CriesArena2d.js` | Gritos KO dedicados para Arena 2D (`CriesArena2d/`, 151 MP3) |
| `engine/Cloud_Save_Supabase.js` | Guardado en la nube opcional (Supabase) |
| `data/essentials_anims.js` | `GEN1_ESSENTIALS_ANIMS` (107 animaciones) y `ESSENTIALS_DATA` |
| `data/essentials_sprites.js` | `ESSENTIALS_BA_SPRITES` (atlas base64 de partículas y efectos) |
| `sw.js` | Service Worker para caché offline PWA |

## 2. Funciones y Puntos de Entrada Clave
- **Mundo 3D & Controles**: `animate`, `startBattle`, `PG1_GLSL.createThreeAuraMaterial` (`#viewport3d`, `#nippleJoyZone`)
- **Combate & Clima**: `executeMove`, `enemyTurn`, `renderBattleUI`, `getWeatherForMove`, `gsapAnimateHpBar`, `gsapPulseHud`, `gsapSwitchInFlash`, `gsapStatusGlow` (`#battleOverlay`)
- **Inspectores 1–5**: `openInspector`, `openInspector2`, `playEssentialsAnim`, `openInspector3`, `openEvoSim`
- **GPU & Shaders**: `PG1_GPU_FX.emitPreset`, `PG1_GLSL.pulsePixi`, `getGlslModeAndColor`
- **Micrófono & Anotación**: `PG1_VOICE_ANNOT` (`#pg1VoicePanel`, `#pg1AnnotOverlay`)
- **Dev Glass (Automatización & Guardrails)**: `PG1_FEATURE_MAP`, `PG1_CONTROL_GLASS`, `PG1_GUARDRAILS.runAll()` (`#pg1DevGlassModal`)
