# Sistema de Lluvia, Charcos Dinámicos y Reflejos en 2 DrawCalls

Documentación técnica extraída del desglose de **扇贝不好吃** (*零粒子 · 2 个 DrawCall 满帧*), adaptada para integrarse en los distintos **weathers** (Lluvia, Tormenta, Niebla/Rocío, Atardecer y Noche) de **Pokémon Gen 1 — Mundo 2.5D** (`Three.js` / `WebGL` en `world_25d_engine.js`).

---

## 1. Arquitectura General (Flujo de Datos Único)

En lugar de usar un `ParticleSystem` pesado + sprites de charcos colocados a mano, **cuatro subsistemas comparten un mismo flujo de datos** con solo **2 DrawCalls** para toda la lluvia y ondas:

1. **`RainBatch` (DrawCall #1):** Malla dinámica única con **360 trazos de lluvia** inclinados (4 vértices por gota) y reciclaje infinito por hash entero respecto a la cámara.
2. **`RippleBatch` (DrawCall #2):** Hasta **72 ondas de doble anillo** emitidas únicamente sobre agua real o charcos activos (con 4 filtros previos).
3. **`SurfaceWetness` (Curva de humedad):** Estado `wetness ∈ [0, 1]` que sube lentamente bajo lluvia (~22 s) y se evapora/filtra despacio al parar (~75 s).
4. **Ruido Homólogo CPU/GPU + Shaders (`Puddle` + `Reflection`):** La lógica (JS/C#) y el shader (GLSL/HLSL) ejecutan **la misma función de ruido hash de doble frecuencia**, sincronizando charcos, brillos de orilla y reflejos sin hacer *readback* de GPU a CPU.

---

## 2. Desglose de Código y Fórmulas del Video

### 2.1 Lluvia en 1 DrawCall (`WeatherRainBatch.cs` → `RainBatch` en Three.js)
- **360 gotas simultáneas**, **4 vértices por gota** (`QuadGradient(p0, p1, p2, p3, tail, head)`), cero asignaciones por frame.
- Degradado de color por vértice (sin textura):
  - `tail` (arriba): `rgba(0.78, 0.88, 0.98, a * 0.16)`
  - `head` (abajo): `rgba(..., a)`
- **Reciclaje por hash entero determinista:** cada gota calcula su posición en módulo respecto al frustum de la cámara para no dejar bordes vacíos al desplazarse.

### 2.2 Ondas de Doble Anillo con 4 Filtros (`WeatherRainView.cs`)
- **DrawCall #1:** `360` gotas (`Order 30000`).
- **DrawCall #2:** `72` ondas de doble anillo (`EmitRippleRing(pos, r)` + `InnerEcho(r * 0.58)`).
- Antes de emitir cada onda se comprueban **4 reglas** para evitar que caigan ondas en suelo seco o estructuras:
  1. No estar bajo techo/edificio (`!IsUnderBuilding`).
  2. No estar en piso manual elevado (`ManualFloorZ == 0`).
  3. No estar sobre tablero de puente (`!BridgeDeck`).
  4. Estar sobre lago real o zona con charco activo (`puddle > threshold`).

### 2.3 Curva de Humedad (`SurfaceWetness.cs`, 46 líneas)
- **Al llover fuerte:** velocidad `+0.045 / s` → tarda **~22 s** en pasar de `0%` a `100%`.
- **Al parar la lluvia:** velocidad `-0.0133 / s` → tarda **~75 s** en secarse gradualmente.
- Fórmula:
  ```js
  const rate = rainTarget > wetness ? 0.045 : 0.0133;
  wetness = moveTowards(wetness, rainTarget, dt * rate);
  ```

### 2.4 Ruido Homólogo CPU/GPU (`SurfaceWetness.cs & Common.hlsl`)
Para que JS/C# sepa exactamente qué coordenadas tienen charco sin leer píxeles de la GPU:
```glsl
float puddleNoise(vec2 p, float seed) {
  return 0.72 * hashNoise(p * 0.32, seed)
       + 0.28 * hashNoise(p * 0.79, seed + 17.0);
}
float level = mix(0.26, 0.51, clamp(wetness, 0.0, 1.0));
```
- Las zonas bajas se llenan primero formando pequeños charcos aislados y luego se conectan en láminas de agua conforme `level` sube.

### 2.5 Máscara de Exclusión y Excepción para Farolas (`WaterSurfaceView.cs`)
- Se usa una máscara 1:1 de terreno:
  - **Prohibido charcos** en: cultivos/tierra arada, arena de playa, interiores, puentes y caminos de madera.
  - **Excepción fina (`Width == 1`):** postes de farola o decoraciones exteriores `1×1` que emiten luz permiten charcos bajo su base (`def.Category == Decoration && def.EmitsLight && !def.RoomBoundary && def.Width == 1`), eliminando cuadrados secos artificiales alrededor del poste.

### 2.6 Shader de Suelo Húmedo + Charco + Borde (`WaterSurfaceCommon.hlsl`)
Tres capas visuales sobre el suelo:
1. **Oscurecimiento frío por humedad:**
   ```glsl
   vec3 damp = base * mix(vec3(1.0), vec3(0.90, 0.87, 0.91), wetness);
   ```
2. **Relleno de charco profundo + borde fino brillante** (umbral `0.12`):
   ```glsl
   float edge = clamp((0.12 - puddle) * 8.0, 0.0, 1.0) * step(0.005, puddle);
   vec3 finalGround = mix(damp, poolColor + edge * 0.08, puddle * 0.82);
   ```

### 2.7 Reflejos Sincronizados Lago + Charcos (`WaterReflection.shader`)
Una sola línea unifica el reflejo del lago (`mask.r`) y el de los charcos (`mask.g * puddle`), restando oclusión (`1.0 - occ.g`):
```glsl
float surface = max(mask.r, mask.g * puddle) * (1.0 - occ.g);
if (surface < 0.001) discard;
rgb = mix(rgb, sourceRgb * 0.9, lampMask * lightAlpha);
```
- Encima se añade una distorsión horizontal pixelada animada por tiempo para simular ondas en los reflejos de árboles, Pokémon y farolas cálidas.

---

## 3. Cómo Integrarlo en los Diferentes Weathers de Pokémon Gen 1 (2.5D)

| Weather | `rainTarget` | `wetness` inicial / curva | Efecto en el Mundo 2.5D |
| :--- | :--- | :--- | :--- |
| **`CLEAR` (Despejado)** | `0.0` | Se seca en `75 s` (`0.0133/s`) | Si venía de lluvia, los charcos se encogen y desaparecen de forma natural |
| **`RAIN` (Lluvia)** | `0.75` | Sube a `~0.035/s` | 220–360 trazos inclinados + humedad fría `(.90,.87,.91)` + charcos con reflejos |
| **`STORM` (Tormenta)** | `1.0` | Sube a `0.045/s` (~22 s) | 360 trazos rápidos + máximo nivel de charcos (`0.51`) + ondas dobles en lago y charcos + flashes de relámpago |
| **`DEW / MIST` (Rocío / Niebla)** | `0.25` | Tope `0.25–0.30` | Sin lluvia pesada; suelo ligeramente oscurecido y húmedo (`damp`) sin formar grandes charcos |
| **`SNOW` (Nieve)** | `0.0` (nieve `1.0`) | Acumulación `+0.055/s`, derrite `-0.015/s` | 360 copos blancos (`#ffffff`) con deriva sinusoidal + manto de nieve blanca sobre el suelo |
| **`DUSK / NIGHT` (Atardecer / Noche)** | Variable | Cualquier `wetness > 0.12` | Activa reflejos cálidos de farolas (`lampMask * lightAlpha`) sobre lago y charcos |

## 4. Implementación `v111` en el Repositorio (`world_25d_engine.js` & `index.html`)

- **DrawCall #1 (`_rainBatch`):** Malla dinámica `BufferGeometry` con `360` quads (`1440` vértices, `720` triángulos), gradiente por vértice (`tail` `a * 0.16` → `head`) y reciclaje infinito por hash relativo al jugador (`frustumCulled = false`).
- **DrawCall #2 (`_rippleBatch`):** Malla `ShaderMaterial` con `72` ranuras de doble anillo (`r` + eco interno `0.58 * r`) filtradas por `_canEmitRippleAt(x, z)` (4 sondas: `!_isUnderBuilding`, `floorZ == 0`, `!_isOnBridgeDeck`, `_isOnLakeWater || _puddleAmountCPU > 0.12`).
- **Ruido Homólogo CPU/GPU:** `_puddleNoiseCPU(x, z, seed)` en JS y `puddleNoise(vec2 p, float seed)` en `_applyWetGroundShader` comparten exactamente la misma mezcla `0.72 * noise(p * 0.32) + 0.28 * noise(p * 0.79)` (cero *readback* GPU→CPU).
- **Controles y API pública (`PG1_WORLD_25D`):**
  - `PG1_WORLD_25D.setWeather("clear" | "mist" | "rain" | "storm" | "snow", { instant?: boolean })`
  - `PG1_WORLD_25D.getWeatherState()` → `{ mode, wetness, rainIntensity, drawCalls: 2, rainStreaks: 360, rippleSlots: 72, activeRipples }`
  - **HUD en `index.html`:** Selector rápido de clima (`Despejado`, `Rocío`, `Lluvia`, `Tormenta`, `Nieve`), badge `#hudWeatherBadge` y medidor en tiempo real `#hudWetnessVal` (`💧 0%`–`100%`).
