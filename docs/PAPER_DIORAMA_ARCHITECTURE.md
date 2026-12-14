# Arquitectura Pop-Up Paper & Diorama 2.5D (`work-gamePK`)

Especificación técnica y guía de implementación basada en la referencia de teatro de papel / diorama en capas (video de referencia `1000022001.mp4`) adaptada al motor Three.js + WebGL del proyecto (`world_25d_engine.js`).

## 1. Principio Central: Escenario de Maqueta Teatral

El estilo busca que el mundo se sienta como un **libro pop-up físico / maqueta de cartón iluminada**:

- Cada edificio, muro, árbol, roca, ola o mueble se comporta como una **lámina recortada** anclada por su base al suelo.
- Las transiciones entre exterior e interior ocurren mediante **pliegues físicos (bisagras)** y cambios de escenario limpios, evitando cortes bruscos o pantallas de carga tradicionales.
- La cámara mantiene una lectura tipo maqueta (`~38°` de inclinación) con acercamiento focal al entrar a interiores.

## 2. Los 6 Pilares Técnicos y su Mapeo al Motor

### 2.1 Bisagra en el Suelo (`Pop-Up Hinge Pivot`)
Todos los elementos verticales rotan desde su borde inferior (`y = 0`), nunca desde su centro geométrico:

- **Estructura**: `pivot = new THREE.Group()` en `(x, 0, z)` y `mesh.position.set(0, h * 0.5, 0)` (o `0.48 * h` para props con inclinación `-0.22`).
- **Estados de rotación en X**:
  - Acostado hacia atrás (oculto / por desplegar): `rotation.x = -Math.PI * 0.48`
  - Erguido en escena: `rotation.x = 0`
  - Abatido hacia adelante (muro que cae para revelar o salir): `rotation.x = +Math.PI * 0.48`
- **Implementación actual en el proyecto**: `envProps` (`popPivot` en `_addProp`) y `_startHousePaperTransition` / `_syncHouseInteriorState` en `world_25d_engine.js`.

### 2.2 Diorama en "U" para Interiores (`3-Wall Cutaway Stage`)
Como se observa en las escenas interiores de la referencia (palacio y cueva):

- Los cuartos se construyen con **3 paredes** (fondo + lateral izquierdo + lateral derecho ligeramente abierto o en ángulo) y **sin pared frontal**, dejando la vista de cámara completamente despejada.
- Las decoraciones internas (cuadros, estanterías, fogatas, mesas, escaleras) se colocan como láminas en capas de profundidad (`z`) dentro de la "U".
- Cuando el interior es más amplio que la huella exterior de la casa, se renderiza en coordenadas dedicadas rodeadas de fondo negro (`0x000000`) para que nunca choque con árboles, rocas o bordes del mapa exterior.

### 2.3 Transiciones Paper-Fold (Entrada, Escaleras y Salida)
Dos variantes compatibles según el caso:

1. **Intercambio de Escenario en 2 Fases (Edificios grandes por dentro)**:
   - **Fase 1 (`t: 0 -> 0.52`)**: El edificio o piso saliente cae hacia adelante como papel (`0 -> +Math.PI * 0.48`) mientras la cámara hace un zoom suave hacia el jugador (`distMul: 1.0 -> 0.74`).
   - **Punto medio (`t = 0.52`)**: Se intercambian las coordenadas/pisos y **la cámara salta al instante** (`_camCurPos` y `_camCurLook`) a la nueva posición del personaje para evitar barridos lentos por la habitación.
   - **Fase 2 (`t: 0.52 -> 1.0`)**: El escenario entrante se levanta desde el suelo (`-Math.PI * 0.48 -> 0`) con seguimiento rápido de cámara (`camRate = 16.0`).
2. **Compuerta / Panel Abatible In-Situ (Muebles, cofres o accesos pequeños)**:
   - Un panel frontal gira hacia abajo (`0 -> +Math.PI * 0.48`) actuando como rampa o puerta abierta sin cambiar de coordenadas.

### 2.4 Materialidad de Papel / Cartón y Sombras
- **Materiales**: `MeshStandardMaterial` con `roughness` alto (`0.86`–`0.95`), `metalness: 0.0`–`0.04`, `alphaTest: 0.28`–`0.35` y `side: THREE.DoubleSide` para siluetas recortadas limpias.
- **Bordes y Contraste**: Siluetas con contorno oscuro definido y textura sutil de grano/fibra sobre las superficies planas.
- **Sombras**: Sombras proyectadas en el suelo (`_addSilhouetteShadow`) para anclar cada recorte al piso y evitar que los sprites parezcan flotando.

### 2.5 Escenografía Dinámica por Capas (`Layered Cutouts`)
Para dar vida al diorama sin modelos 3D pesados:

- **Láminas paralelas animadas**: Filas de olas, pasto o arbustos en distintos planos `Z` con oscilación sinusoidal desfasada (`phase` por instancia).
- **Fuego, humo y partículas de papel**: Recortes planos de llamas o espirales animados mediante escala y rotación suave, combinados con `PointLight` cálido (`_addLanternGlow`) y motas de luz flotantes (`_southForestMotes`).

### 2.6 Cámara de Maqueta e Iluminación Focal
- **Ángulo**: Elevación isométrica cómoda (`~38°`) con seguimiento suave (`lerp`) en exploración normal y seguimiento rápido durante transiciones.
- **Luz cálida focal**: Luces puntuales ámbar (`0xfbbf24`) en faroles, chimeneas o fogatas para generar contraste teatral entre las zonas iluminadas y la penumbra exterior.

## 3. Checklist para Implementar Nuevos Edificios o Zonas Paper-Diorama

1. **Anclaje**: Todo grupo vertical debe tener su pivote en `y = 0` (`popPivot`) antes de rotar.
2. **Diorama abierto**: Ningún interior debe tener muro opaco entre la cámara y el personaje.
3. **Colisiones separadas**: Registrar `zoneColliders` (`boxPoly`) y `zoneObstacles` independientes para cada escenario.
4. **Seguimiento de cámara**: En cualquier transición con cambio de coordenadas, actualizar `_camCurPos` y `_camCurLook` en el punto medio del pliegue.
5. **Rendimiento (iPad Pro M1)**: Reutilizar geometrías/texturas cacheadas, limitar luces dinámicas activas por zona y mantener `alphaTest` en lugar de transparencias pesadas cuando sea posible.
