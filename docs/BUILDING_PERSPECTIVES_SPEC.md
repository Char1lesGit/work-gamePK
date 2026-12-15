# Especificación de las 6 Perspectivas de Arquitectura para Edificios (Concept Art & Motor 2.5D/3D)

Documentación técnica compilada a partir de la guía **«Las 6 perspectivas de arquitectura más usadas en arte conceptual de videojuegos» (游戏原画常用的六种建筑视角提示词)** y su traducción directa al código en `engine/building_perspectives.js` (`PG1_BUILDING_PERSPECTIVES`).

## 1. Catálogo de las 6 Perspectivas

| ID en código | Nombre (ES) | Nombre original (ZH) | Proyección | Yaw (Horizontal) | Pitch (Vertical) | Uso / Características |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `front_ortho` | Vista Frontal Plana | 正面平视角 | Ortográfica | `0°` | `0°` | Cámara exactamente de frente. Solo se ve la fachada frontal; no muestra laterales ni parte superior del techo. |
| `low_angle_up` | Vista Contrapicada | 仰视视角 | Perspectiva (`FOV 54°`) | `0°` | `+15°` (desde abajo hacia arriba) | Cámara baja mirando hacia arriba. Resalta altura, monumentalidad, grandeza y convergencia vertical marcada. |
| `front_top_30` | Vista Frontal Inclinada 30° | 正面斜俯视角 | Ortográfica | `0°` | `-30°` | Muestra simultáneamente la fachada frontal y la superficie superior del techo sin mostrar los laterales izquierdo ni derecho. |
| `isometric_std` | Vista Isométrica Estándar | 标准等距视角 | Ortográfica | `45°` (frontal derecho) | `-35.264°` (`-atan(1/√2)`) | Aristas verticales estrictamente verticales, ejes del suelo a `30°` respecto a la horizontal y cero deformación de perspectiva. |
| `iso45_low_20` | Oblicua 45° Picado Bajo 20° | 斜45°低俯视角 | Ortográfica | `45°` (frontal derecho) | `-20°` | Muestra ampliamente la fachada frontal y el lateral derecho, y solo una pequeña porción del techo superior. |
| `iso45_high_60` | Oblicua 45° Picado Alto 60° | 斜45°高俯视角 | Ortográfica | `45°` (frontal derecho) | `-60°` | El techo superior ocupa la mayor parte del área visual; las paredes frontal y lateral tienen menor área visible. |

## 2. Prompts Originales y Traducidos (para Generación de Assets)

- **`front_ortho`**:
  - ZH: `建筑正面平视，正交投影，镜头正对建筑正面，不显示左右侧面和屋顶上表面`
  - ES: `Vista frontal plana del edificio, proyección ortográfica, cámara exactamente frente a la fachada frontal, sin mostrar los lados izquierdo/derecho ni la superficie superior del techo.`
- **`low_angle_up`**:
  - ZH: `建筑极低位仰视视角，从建筑下方向上观察，突出建筑的高大和宏伟感，具有明显的仰视透视关系。`
  - ES: `Vista contrapicada desde posición muy baja mirando hacia arriba, resaltando la altura e imponencia del edificio con perspectiva ascendente marcada.`
- **`front_top_30`**:
  - ZH: `建筑正面斜俯视，水平旋转角度为0度，镜头向下俯视30度，同时展示正面和屋顶上表面，不显示左右侧面。`
  - ES: `Vista frontal inclinada hacia abajo, rotación horizontal de 0 grados, cámara inclinada 30 grados hacia abajo mostrando fachada frontal y techo superior sin mostrar los laterales.`
- **`isometric_std`**:
  - ZH: `正交投影，建筑右前方45度，向下俯视约35.3度，竖直边保持垂直，地面两组轴线分别与水平线呈30度夹角，无透视收缩`
  - ES: `Proyección ortográfica, ángulo frontal derecho de 45 grados, inclinación hacia abajo de ~35.3 grados, aristas verticales paralelas, ejes del suelo a 30 grados respecto a la horizontal, sin contracción por perspectiva.`
- **`iso45_low_20`**:
  - ZH: `建筑右前方45度视角，向下俯视20度，正面和右侧面展示充分，少量展示屋顶上表面，正交投影。`
  - ES: `Vista oblicua frontal derecha a 45 grados, inclinación hacia abajo de 20 grados, mostrando ampliamente fachada frontal y lateral derecho con poca superficie del techo, proyección ortográfica.`
- **`iso45_high_60`**:
  - ZH: `建筑右前方45度视角，向下俯视60度，正交投影，屋顶上表面占主要视觉面积，正面和侧面墙体可见面积较小。`
  - ES: `Vista oblicua frontal derecha a 45 grados, inclinación hacia abajo de 60 grados, proyección ortográfica, superficie superior del techo dominante y paredes frontal/lateral con menor área visible.`

## 3. Regla Clave del White-Box (白模参考图)

Para controlar con precisión la perspectiva al generar o renderizar cualquier edificio, se construye primero una **maqueta white-box 3D** (`PG1_BUILDING_PERSPECTIVES.makeWhiteboxBuildingGroup`) con cuerpo principal, techo a dos aguas, puerta, ventanas, escalinata y base cuadriculada, y se proyecta con `computeCameraPose(presetId, target, radius)` en cualquiera de las 6 vistas.

## 4. Uso Rápido en el Motor 2.5D

```js
// Listar las 6 perspectivas disponibles
PG1_WORLD_25D.getBuildingPerspectives();

// Colocar la cámara del mundo sobre un edificio en cualquiera de las 6 perspectivas
PG1_WORLD_25D.setBuildingPerspective("isometric_std", { x: 0, y: 1.5, z: -2 }, 14);

// Crear una maqueta White-Box 3D parametrizable para previsualizar o proyectar el edificio
const whitebox = PG1_WORLD_25D.createWhiteboxBuilding({ width: 4.8, height: 3.2, depth: 4.0 });

// Volver a la cámara normal de exploración
PG1_WORLD_25D.clearBuildingPerspective();
```
