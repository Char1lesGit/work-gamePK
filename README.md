# Pokémon Gen 1 — Estudio de Sprites & Mundo 2.5D

Prototipo web HD-2D / 2.5D en **Three.js (WebGL)** que combina un mundo explorable de la 1.ª generación (**Pueblo Paleta** y **Lago Cristal**) con inspectores de animación por partes, efectos de combate y Pokédex de los 151 Pokémon.

🔗 **Jugar en vivo (GitHub Pages):** https://char1lesgit.github.io/work-gamePK/

## Características principales

- **Mundo 2.5D interactivo (`world_25d_engine.js`)**:
  - **Pueblo Paleta** con casa de 2 pisos explorable, faroles con iluminación dinámica, ciclo día/noche, estaciones (*Spring, Summer, Autumn, Winter*) y arbustos con encuentros Pokémon.
  - **Lago Cristal** al norte con cascada animada de 16 cuadros, efecto de curvatura en el horizonte, hierba interactiva y modo de cámara libre 360°.
- **Personaje y acompañante en pixel art**:
  - Sprites de Dawn en 4 direcciones para reposo (`idle`), caminar (`walk`) y correr (`run`).
  - Pokémon acompañante que te sigue por el mapa y participa en combates por turnos.
- **Colisiones y rendimiento (`collision_pipeline.js`)**:
  - Colisiones convexas y circulares suaves para muros, lago, río, rocas y muebles interiores.
  - Arranque inmediato con descarga en segundo plano y caché local en IndexedDB / Service Worker (`sw.js`).
- **Inspectores y herramientas**:
  - Visor de partes animadas, efectos por tipo y compatibilidad con recursos de PokéAPI, PMDCollab y sprites pixel art personalizados.

## Controles

- **Moverse:** `W A S D` / Flechas del teclado o joystick táctil en pantalla (iPad / móvil).
- **Correr:** Mantener `Shift` (o mover el joystick al máximo).
- **Interactuar (puertas, carteles, cofres, suministros):** Tecla `E` o botón contextual en pantalla.

## Archivos principales (`main`)

- `index.html` — Interfaz principal, menús, sistema de combate e inspectores.
- `world_25d_engine.js` — Motor 2.5D en Three.js, iluminación, cámara, zonas y animaciones.
- `farm_assets_25d.js` — Texturas del entorno, mapas, cascada y sprites de Dawn en WebP.
- `farm_shadows_25d.js` — Sombras proyectadas de props y estructuras.
- `gen1_overworld_sprites.js` — Hojas de sprites overworld de los 151 Pokémon.
- `collision_pipeline.js` — Resolución geométrica de colisiones 2.5D.
- `sw.js` — Service Worker para caché offline.
