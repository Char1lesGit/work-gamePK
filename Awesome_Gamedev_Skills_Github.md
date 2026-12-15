# Awesome GameDev Agent Skills — Guía para `Char1lesGit/work-gamePK`

Recopilación técnica extraída de [gamedev-skills/awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) y su sitio oficial [gamedev-skills.github.io/awesome-gamedev-agent-skills](https://gamedev-skills.github.io/awesome-gamedev-agent-skills/) (licencia Apache-2.0, 82 skills para 12 motores), filtrada para **Pokémon Gen 1 Mundo 2.5D** (Three.js r187 / WebGL / Canvas / iPad Pro M1).

---

## 1. Qué es y cómo funciona

- **Formato abierto `SKILL.md`**: Cada skill es una carpeta con un archivo `SKILL.md` (metadatos + guía técnica verificada contra documentación oficial de cada motor). No es una librería runtime de JavaScript, sino conocimiento estructurado que cargan agentes como **Gemini CLI, Claude Code, Codex, Cursor, Windsurf, Cline, GitHub Copilot y Antigravity**.
- **Router automático (`router/SKILL.md`)**:
  1. Detecta el motor leyendo los archivos del proyecto (en nuestro caso, Three.js / HTML5 / JS).
  2. Lee la petición del usuario para identificar el concepto (IA, shaders, guardado, game feel) o género (RPG).
  3. Carga únicamente las 2 o 3 skills necesarias en orden: **motor → disciplina → género**, dejando las demás sin cargar para no saturar el contexto.

---

## 2. Skills recomendadas para `work-gamePK`

### A. Motor Web (`skills/web-engines/` — Three.js r187)
| Skill | Alcance en el repo | Uso directo en Pokémon Gen 1 2.5D |
| :--- | :--- | :--- |
| `threejs-scene-setup` | Escena, cámara, renderer, `setAnimationLoop`, `resize`, `OrbitControls`, `WebGPURenderer` | Ciclo de render estable, ajuste al rotar el iPad y futura migración de WebGL a `WebGPURenderer`. |
| `threejs-materials-lighting` | Materiales `Standard`, `Physical` y `Unlit`, luces, sombras, entornos HDR y *tone mapping* | Mantener sprites pixel-art PMD en materiales `unlit` sin alterar colores, junto con sombras e iluminación ambiental. |
| `threejs-gltf-loading` | Carga glTF/GLB con DRACO, Meshopt, KTX2, `AnimationMixer` y `SkeletonUtils` | Útil si se añaden props o edificios 3D ligeros (estadios, centros Pokémon, objetos) al mundo 2.5D. |
| `Browser game playtesting` | Pruebas y refinamiento de juegos en navegador | Validar controles táctiles, colisiones y animaciones en navegador/iPad. |

### B. Disciplinas transversales (`skills/disciplines/` — Any Engine)
| Skill | Alcance en el repo | Uso directo en Pokémon Gen 1 2.5D |
| :--- | :--- | :--- |
| `create-game-assets` | Guías de estilo, sprites, pixel art, tilesets, iconos, texturas, QA y licencias | Estandarizar hojas PMD, normalización de celdas y verificación visual dentro del juego. |
| `Game Visuals` | Dirección visual y consistencia gráfica | Cohesión entre el terreno 2.5D, props de Pueblo Paleta y sprites PMD. |
| `game-ai` | FSM, Behavior Trees, Utility AI o GOAP; percepción, *steering* y *pathfinding* A* | IA de Pokémon en Pueblo Paleta (patrulla, interacción con pelota, descanso `sleep`, duelos). |
| `ai-behavior-trees-utility-ai` | Árboles de comportamiento y Utility AI con *Blackboard* y curvas de respuesta | Comportamientos reactivos para Pokémon salvajes y compañeros. |
| `game-feel` | *Juice*: *screen shake* por trauma, *hit-stop*, *tweens*, *squash & stretch*, *knockback* | Impacto físico al disparar `attack`, `special_attack` y `hurt`. |
| `shader-programming` | Efectos en GLSL (y HLSL): *dissolve*, *outline*, *fresnel rim*, post-procesado | Borde de selección al tocar un Pokémon, efecto *dissolve* al capturar/debilitar. |
| `camera-systems` | Seguimiento 2D con *deadzone* y *look-ahead*, órbita 3D | Suavizado de cámara 2.5D al caminar o correr en diagonal. |
| `input-systems` | Acciones nombradas, *deadzones* de joystick, *buffers* y reasignación | Joystick virtual táctil en iPad + teclado en escritorio. |
| `performance-optimization` | Medir CPU vs GPU, reducir *draw calls*, *object pooling*, evitar picos de GC | Mantener 60 FPS en iPad Pro M1 con múltiples Pokémon animados y partículas. |
| `game-ui-ux` | Anclas, escalado, *safe areas*, foco, HUD por eventos y accesibilidad | Interfaz limpia en iPad (evitar bordes redondeados/barra inferior) y Mochila/Selector. |
| `save-systems` | Serialización, ranuras, autoguardado, escrituras atómicas y migración de versiones | Guardar equipo capturado, posiciones en Pueblo Paleta y progreso sin corromper datos. |
| `audio-design` | Buses de audio, volumen en dB, *ducking*, música adaptativa, variación SFX | Música de Pueblo Paleta, gritos Pokémon y variación de sonido en pasos y golpes. |
| `dialogue-systems` | Diálogos ramificados (JSON/Ink/Yarn), condiciones, variables y localización | Diálogos con NPCs, carteles y eventos del santuario. |

### C. Género y Flujo de trabajo (`skills/genres/` y `skills/workflows/`)
| Skill | Alcance en el repo | Uso directo en Pokémon Gen 1 2.5D |
| :--- | :--- | :--- |
| `rpg` | Stats con pila de modificadores, curvas de XP, fórmulas de daño, objetos, equipo y misiones | Sistema de combate por turnos entre Pokémon de overworld y tu equipo. |
| `Game Loop` | Convierte una idea en juego jugable y lo refina mediante ciclos de *playtest* | Iterar mecánicas nuevas (combate, captura, exploración) con pruebas rápidas. |
| `prototype-fast` | Prototipo rápido con HUD de depuración, *playtest* y ajuste o descarte | Probar mecánicas experimentales antes de integrarlas al motor principal. |
| `game-docs` | GDD de una página sincronizado con el código | Mantener documentadas las mecánicas de `work-gamePK` en GitHub. |

---

## 3. Cómo instalarlo en tu repositorio o entorno local

### Opción 1: CLI universal (Node.js 22.20 o superior)
```bash
# Instalar todas las skills (detecta automáticamente tu agente)
npx skills add gamedev-skills/awesome-gamedev-agent-skills -y

# O instalar apuntando a un agente específico
npx skills add gamedev-skills/awesome-gamedev-agent-skills -a gemini-cli
```

### Opción 2: Instalación manual en GitHub (`.agents/skills/`)
Puedes copiar únicamente el `router/` y las carpetas de skills que uses (por ejemplo `threejs-scene-setup`, `threejs-materials-lighting`, `game-ai`, `game-feel`, `rpg`, `performance-optimization`, `save-systems`) dentro de la carpeta estándar compartida en la raíz de tu repo:

- **Gemini CLI / Codex / GitHub Copilot / Antigravity**: `.agents/skills/`
- **Cursor**: `.cursor/skills/` (también lee `.agents/skills/`)
- **Claude Code**: `.claude/skills/`
- **Windsurf**: `.devin/skills/` (también lee `.windsurf/skills/`)
- **Cline**: `.cline/skills/`
- **Kiro**: `.kiro/skills/`
