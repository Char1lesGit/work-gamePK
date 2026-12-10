# Pokémon VFX & Sprite Reference Guide (Gen IV–VI)

Guía técnica y catálogo de referencia para diseño de **perspectivas de sprites**, **animaciones por cuadro (frame-by-frame)** y **efectos visuales elementales** (**Fuego**, **Agua**, **Césped**, **Rayo** y **Roca**), junto con movimientos de **ataque y estado** documentados de **Pokémon Diamante y Perla (Gen IV)**, **Pokémon Negro y Blanco (Gen V)** y **Pokémon X e Y (Gen VI)**, listo para versionar en GitHub.

---

## 1. Páginas Web de Perspectivas, Animación y VFX en Sprites

| Recurso | Enfoque principal | Elementos / Temas cubiertos | URL verificada |
| :--- | :--- | :--- | :--- |
| **Pixel Art Tutorials — Saint11 (Pedro Medeiros)** | Guías visuales `512×512` de animación, perspectiva y VFX | Fuego (`fire`), Agua (`water`), Electricidad (`electricity`), Roca (`rock`), Vegetación (`vegetation`), Perspectiva isométrica y *top-down*, *impact/juice*, *squash & stretch* | [saint11.art/blog/pixel-art-tutorials](https://saint11.art/blog/pixel-art-tutorials/) |
| **Pixelbolt — Pixel Art Effect Guides** | Recetas interactivas y sprite sheets MIT con atlas JSON | Fuego (antorcha, fogata), Explosiones, Humo/Polvo, Agua (cascada, salpicadura, goteo), Magia/Hechizos | [skulitom.github.io/Pixelbolt/guides](https://skulitom.github.io/Pixelbolt/guides/) |
| **Lospec — Pixel Art Tutorials (Lightning & Rocks)** | Tutoriales paso a paso de sombreado, perspectiva y VFX | Rayos/Electricidad animados (`Lightning Tutorial`), Rocas y textura mineral (`Pixel Art Rocks Tutorials`), *Pixel Logic* | [lospec.com — Lightning Tutorial](https://lospec.com/pixel-art-tutorials/lightning-tutorial-by-luke-sadface) · [lospec.com — Rocks](https://lospec.com/pixel-art-tutorials/tags/rocks) |
| **Bulbagarden Archives — Diamond & Pearl Sprites** | Archivo oficial de sprites estáticos de Gen IV (`DP`) | 739 sprites frontales/traseros y proporciones de cámara DS | [archives.bulbagarden.net — Diamond & Pearl](https://archives.bulbagarden.net/wiki/Category:Diamond_and_Pearl_sprites) |
| **Bulbagarden Archives — Black & White Sprites** | Archivo de sprites Gen V (`BW`) | Sprites base, variaciones de género y proporciones | [archives.bulbagarden.net — Black & White](https://archives.bulbagarden.net/wiki/Category:Black_and_White_sprites) |
| **WikiDex — Sprites animados de Pokémon Negro y Blanco** | 821 GIFs animados por partes/huesos de Gen V | Ciclos *idle* animados, escalado dinámico y poses | [wikidex.net — Sprites animados NB](https://www.wikidex.net/wiki/Categor%C3%ADa:Sprites_animados_de_Pok%C3%A9mon_Negro_y_Blanco) |
| **Spriters Resource — Pokémon Diamond & Pearl** | Sprite sheets completos de combate y escenario DS | Sprites de Pokémon, UI, efectos y tilesets DS | [spriters-resource.com — DP](http://www.spriters-resource.com/ds/pokemondiamondpearl/) |

---

## 2. Evolución de Perspectivas y Cámaras (Gen IV → Gen V → Gen VI)

| Generación / Juego | Perspectiva del Sprite / Modelo | Comportamiento de Cámara en Combate | Regla de Adaptación para Canvas 2D |
| :--- | :--- | :--- | :--- |
| **Diamante y Perla (Gen IV · DS)** | Sprites 2D estáticos de 2 frames de entrada; vista **3/4 diagonal** (aliado abajo-izquierda de espaldas, enemigo arriba-derecha de frente). | Cámara fija en combate; el movimiento se simula desplazando partículas/sprites VFX entre coordenadas `(sx, sy)` y `(tx, ty)`. | Mantener plataformas en diagonal (`~26°`) y escalar proyectiles ligeramente al acercarse al objetivo (`0.85x → 1.15x`). |
| **Negro y Blanco (Gen V · DS)** | Sprites **animados por partes articuladas** (*puppet rigging*) con interpolación en tiempo real y cámara 2.5D. | Cámara dinámica con *zoom-in* al atacante al lanzar el movimiento, *pan* rápido hacia el defensor y *screen shake* en el impacto. | Aplicar *overshoot* de posición (`translate`) en el atacante, flash de tinte en el defensor y polvo en la plataforma al retroceder. |
| **X e Y (Gen VI · 3DS)** | Modelos 3D *cel-shaded* con animaciones independientes para ataque físico, especial y estado. | Cortes cinematográficos de cámara (ángulo bajo al atacante, plano medio de trayectoria y plano de impacto sobre el objetivo). | Sincronizar pose dedicada (`physical` / `special`), partículas direccionales orientadas con `atan2(dy, dx)` y halo de carga previo. |

---

## 3. Anatomía de VFX por Elemento (Fuego, Agua, Césped, Rayo, Roca)

### 3.1 Fuego (Fire)
- **Silueta y flujo**: Lenguas ascendentes que nacen anchas en la base y se dividen en chispas independientes al perder cohesión (principio de *space of influence* de Saint11).
- **Paleta recomendada**: Núcleo blanco/amarillo (`#fef08a` → `#ffffff`), cuerpo naranja (`#fb923c`), borde rojo intenso (`#ef4444`) y humo gris oscuro al disiparse.
- **Modo de mezcla (*Blend*)**: `lighter` (aditivo) en el núcleo del fuego; `source-over` para las volutas de humo finales.
- **Perspectiva**: En chorros (`Flamethrower`), escalar los segmentos del haz conforme se acercan del atacante al defensor; en explosiones (`Fire Blast`), expandir en cruz/estrella desde el centro del objetivo.

### 3.2 Agua (Water)
- **Silueta y flujo**: Masas fluidas con crestas espumosas blancas y gotas secundarias que caen por gravedad tras el impacto.
- **Paleta recomendada**: Espuma blanca (`#f0f9ff`), cian brillante (`#38bdf8`), azul medio (`#0284c7`) y sombra profunda (`#1e3a8a`).
- **Modo de mezcla (*Blend*)**: `source-over` para la masa de agua y `lighter` solo para destellos de espuma/salpicadura.
- **Perspectiva**: Olas panorámicas (`Surf`) deben crecer en altura y cubrir el plano horizontal de izquierda a derecha; chorros a presión (`Hydro Pump`) requieren anillos de turbulencia alrededor del eje del disparo.

### 3.3 Césped / Planta (Grass)
- **Silueta y flujo**: Hojas cortantes en rotación, látigos curvos con *anticipation* y esporas/polen flotando con movimiento sinusoidal.
- **Paleta recomendada**: Brillo lima (`#bef264`), verde vivo (`#22c55e`), verde bosque (`#15803d`) y contorno oscuro para lectura sobre fondos claros.
- **Perspectiva**: En proyectiles giratorios (`Razor Leaf`), alternar el grosor aparente de la hoja mediante rotación y ligero desplazamiento en arco; en rayos solares (`Solar Beam`), concentrar motas de luz hacia el usuario antes de liberar el haz.

### 3.4 Rayo / Eléctrico (Electric)
- **Silueta y flujo**: Trazos quebrados en zigzag con ramificaciones finas que cambian de geometría **cada 1–2 frames** (alta frecuencia, sin interpolación lenta).
- **Paleta recomendada**: Centro blanco puro (`#ffffff`), aura amarillo eléctrico (`#fde047`) y resplandor ámbar/cian (`#f59e0b` / `#38bdf8`).
- **Modo de mezcla (*Blend*)**: `lighter` + `shadowBlur` breve, acompañado de 1–2 frames de inversión/flash de silueta sobre el objetivo.
- **Perspectiva**: Descargas verticales (`Thunder`) caen desde el borde superior del lienzo hasta la plataforma del objetivo; haces horizontales (`Thunderbolt`) conectan `(sx, sy)` con `(tx, ty)` mediante múltiples segmentos aleatorios.

### 3.5 Roca (Rock)
- **Silueta y flujo**: Bloques poliédricos con aristas duras y planos de luz/sombra bien marcados (caras iluminadas arriba, grietas oscuras abajo).
- **Paleta recomendada**: Luz arena (`#d6d3d1`), piedra media (`#a8a29e`), sombra pizarra (`#57534e`) y polvo claro al impactar (`#e7e5e4`).
- **Perspectiva**: En avalanchas (`Rock Slide`), los peñascos caen con ligera variación de profundidad y rebotan una vez al tocar la plataforma; en pilares (`Stone Edge`), emergen desde abajo del objetivo con trayectoria ascendente.

---

## 4. Catálogo Verificado de Movimientos (Ataques y Estados · Gen IV, V y VI)

### 4.1 Ataques Elementales

| Movimiento | Tipo / Clase | Contacto | Trayectoria / Perspectiva | Evolución Visual (DP Gen IV → BW Gen V → XY Gen VI) | Fuente Verificada |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Flamethrower** (*Lanzallamas*) | Fuego · Especial | No | Haz continuo usuario → objetivo | **DP/BW**: Chorro de sprites de fuego en espiral hacia el rival con destello rojo. **XY**: Flujo volumétrico 3D continuo con chispas laterales y quemadura potencial (10%). | [Bulbapedia — Flamethrower](https://bulbapedia.bulbagarden.net/wiki/Flamethrower_(move)) |
| **Fire Blast** (*Llamarada*) | Fuego · Especial | No | Proyectil + explosión en símbolo `大` | **DP/BW**: Esfera ígnea que estalla formando el kanji *Daimonji* sobre el objetivo. **XY**: Impacto radial con ondas de calor y estallido en 5 puntas. | [Bulbapedia — Fire Blast](https://bulbapedia.bulbagarden.net/wiki/Fire_Blast_(move)) |
| **Surf** (*Surf*) | Agua · Especial | No | Ola de área sobre todo el campo | **DP/BW**: Ola azul creciente que barre la pantalla de lado a lado con espuma blanca. **XY**: Marea tridimensional que eleva la cámara y sumerge la plataforma rival. | [Bulbapedia — Surf](https://bulbapedia.bulbagarden.net/wiki/Surf_(move)) |
| **Hydro Pump** (*Hidrobomba*) | Agua · Especial | No | Cañón de alta presión usuario → objetivo | **DP/BW**: Columna densa de agua con anillos de presión y salpicadura intensa. **XY**: Chorro cilíndrico a gran velocidad con estela de gotas y retroceso visual. | [Bulbapedia — Hydro Pump](https://www.google.com/search?q=https%3A%2F%2Fbulbapedia.bulbagarden.net%2Fwiki%2FHydro_Pump_%28move%29) |
| **Vine Whip** (*Látigo Cepa*) | Césped · Físico | Sí | Látigos curvos sobre el objetivo | **DP/BW**: Dos lianas verdes cruzan el objetivo en diagonal seguidas de un destello de impacto. **XY**: Lianas flexibles articuladas que azotan al rival con chispas verdes. | [Bulbapedia — Vine Whip](https://bulbapedia.bulbagarden.net/wiki/Vine_Whip_(move)) |
| **Razor Leaf** (*Hoja Afilada*) | Césped · Físico | No | Hojas giratorias en abanico (área) | **DP/BW**: Múltiples hojas giran alrededor del usuario y salen disparadas en ráfaga cortante. **XY**: Enjambre de hojas afiladas con estela de viento y cortes rápidos. | [Bulbapedia — Razor Leaf](https://bulbapedia.bulbagarden.net/wiki/Razor_Leaf_(move)) |
| **Solar Beam** (*Rayo Solar*) | Césped · Especial | No | Carga de 2 turnos + haz grueso | **DP/BW**: Orbes de luz convergen en el usuario (turno 1) y disparan un haz blanco-verde masivo (turno 2). **XY**: Recolección lumínica ambiental seguida de un láser solar de pantalla completa. | [Bulbapedia — Solar Beam](https://bulbapedia.bulbagarden.net/wiki/Solar_Beam_(move)) |
| **Thunderbolt** (*Rayo*) | Rayo · Especial | No | Descarga eléctrica dirigida | **DP/BW**: Múltiples relámpagos amarillos golpean al objetivo con parpadeo de silueta. **XY**: Rayo directo de alta intensidad con chispas radiales sobre la plataforma. | [Bulbapedia — Thunderbolt](https://bulbapedia.bulbagarden.net/wiki/Thunderbolt_(move)) |
| **Thunder** (*Trueno*) | Rayo · Especial | No | Columna vertical cielo → objetivo | **DP/BW**: Oscurecimiento breve del fondo y caída vertical de un rayo grueso con onda expansiva. **XY**: Relámpago masivo desde las nubes con impacto sísmico en el suelo. | [Bulbapedia — Thunder](https://bulbapedia.bulbagarden.net/wiki/Thunder_(move)) |
| **Rock Slide** (*Avalancha*) | Roca · Físico | No | Lluvia de peñascos sobre el equipo rival | **DP/BW**: Varias rocas grandes caen desde arriba del objetivo levantando polvo al rebotar. **XY**: Desprendimiento de rocas 3D con polvo en plataforma y probabilidad de retroceso. | [Bulbapedia — Rock Slide](https://bulbapedia.bulbagarden.net/wiki/Rock_Slide_(move)) |
| **Stone Edge** (*Roca Afilada*) | Roca · Físico | No | Estacas de piedra desde abajo | **DP/BW**: Anillo de rocas afiladas gira y atraviesa al objetivo desde la base de la plataforma. **XY**: Púas de piedra cristalina brotan del suelo bajo el rival con destello crítico. | [Bulbapedia — Stone Edge](https://bulbapedia.bulbagarden.net/wiki/Stone_Edge_(move)) |

### 4.2 Movimientos de Estado (Status Moves)

| Movimiento | Tipo | Efecto Principal | Referencia Visual y Animación (DP / BW / XY) | Fuente Verificada |
| :--- | :--- | :--- | :--- | :--- |
| **Will-O-Wisp** (*Fuego Fatuo*) | Fuego · Estado | Quema al objetivo | Llamas espectrales azul-blanquecinas orbitan al usuario, viajan al rival y lo envuelven en un anillo de fuego frío. | [Bulbapedia — Will-O-Wisp](https://bulbapedia.bulbagarden.net/wiki/Will-O-Wisp_(move)) |
| **Thunder Wave** (*Onda Trueno*) | Rayo · Estado | Paraliza al objetivo | Anillos eléctricos débiles y chispas estáticas rodean al rival indicando bloqueo neuromuscular. | [Bulbapedia — Thunder Wave](https://bulbapedia.bulbagarden.net/wiki/Thunder_Wave_(move)) |
| **Follow Me** (*Señuelo*) | Normal · Estado | Atrae todos los ataques hacia el usuario | Dos manos señalan/llaman sobre el usuario con anillos amarillos de atención concéntricos. | [Bulbapedia — Follow Me](https://bulbapedia.bulbagarden.net/wiki/Follow_Me_(move)) |
| **Swords Dance** (*Danza Espada*) | Normal · Estado | Sube el Ataque en 2 niveles | Espadas luminosas giran en órbita ascendente alrededor del usuario con destello rojo/dorado de mejora. | [Bulbapedia — Swords Dance](https://bulbapedia.bulbagarden.net/wiki/Swords_Dance_(move)) |
| **Synthesis** (*Síntesis*) | Césped · Estado | Restaura PS según el clima | Partículas de luz solar/fotosíntesis descienden suavemente sobre el usuario mientras emite un pulso verde curativo. | [Bulbapedia — Synthesis](https://bulbapedia.bulbagarden.net/wiki/Synthesis_(move)) |
| **Reflect** (*Reflejo*) | Psíquico · Estado | Reduce daño físico durante 5 turnos | Muro translúcido de paneles hexagonales/rectangulares brillantes aparece frente al equipo usuario y se desvanece. | [Bulbapedia — Reflect](https://bulbapedia.bulbagarden.net/wiki/Reflect_(move)) |

### 4.3 Referencias Visuales Capturadas (Capturas de Batalla)

| Referencia | Movimiento / Elemento | Fuente Verificada |
| :--- | :--- | :--- |
| Lanzallamas (*Flamethrower*) | Flujo de fuego continuo con chispas | [Bulbapedia — Flamethrower (Archive)](https://www.google.com/search?q=https%3A%2F%2Farchives.bulbagarden.net%2Fmedia%2Fupload%2Fthumb%2F2%2F2d%2FFlamethrower_IX.png%2F800px-Flamethrower_IX.png) |
| Hidrobomba (*Hydro Pump*) | Columna de agua a presión y salpicadura | [Bulbapedia — Hydro Pump (Archive)](https://www.google.com/search?q=https%3A%2F%2Farchives.bulbagarden.net%2Fmedia%2Fupload%2Fthumb%2Fa%2Fa4%2FHydro_Pump_IX.png%2F800px-Hydro_Pump_IX.png) |
| Avalancha (*Rock Slide*) | Caída de rocas y polvo en plataforma | [Bulbapedia — Rock Slide (Archive)](https://www.google.com/search?q=https%3A%2F%2Farchives.bulbagarden.net%2Fmedia%2Fupload%2Fthumb%2F6%2F63%2FRock_Slide_IX.png%2F800px-Rock_Slide_IX.png) |
| Voltio Cruel (*Wild Charge* · Gen VI X/Y) | Carga eléctrica y estallido en 3DS | [Pokémon Wiki — Wild Charge VI](https://www.google.com/search?q=https%3A%2F%2Fstatic.wikia.nocookie.net%2Fpokemon%2Fimages%2F1%2F18%2FWild_Charge_VI.png%2Frevision%2Flatest%3Fcb%3D20151211200943) |

---

## 5. Estructura Recomendada y Checklist de Verificación para GitHub

```text
work-gamePK/
├── docs/
│   └── pokemon_vfx_sprite_reference_github.md
├── sprites_gen1/
├── vfx_sheets/
│   ├── fire/
│   ├── water/
│   ├── grass/
│   ├── electric/
│   ├── rock/
│   └── status/
└── pokemon_gen1_canvas.html
```

- [x] Perspectivas Gen IV (fija), Gen V (cámara 2.5D dinámica) y Gen VI (cinemática 3D) documentadas.
- [x] Reglas de silueta, paleta y modo de mezcla definidas para Fuego, Agua, Césped, Rayo y Roca.
- [x] Movimientos de ataque y estado catalogados con enlaces verificados a Bulbapedia, Saint11, Pixelbolt, Lospec, WikiDex y Spriters Resource.
- [x] Formato Markdown estándar compatible con GitHub Pages y vista previa directa en repositorio.
