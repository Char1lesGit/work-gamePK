# Receta Técnica: Sprite Stacking 360° Pro (Doble Pasada con Contorno Automático)

Guía verificada a partir de la nave espacial X-Wing S-Foil (`buildStarfighterStackSlices`, `pg1-studio-v287`–`v289`) en **Villa Oeste (`work-gamePK`)**. Úsala para crear naves, vehículos, edificios, props o criaturas con nitidez de galería en **360°** y rendimiento fluido en **iPad Pro M1 (Safari WebKit)**.

## 1. Los 6 Principios que Hacen la Diferencia

1. **Resolución de corte suficiente (`48×48` a `64×64` px):**
   - Los props simples en `18×18` funcionan para siluetas básicas, pero los objetos héroe (naves, autos detallados, edificios) necesitan `56×64` px para definir líneas de panel, cabinas, cañones, antenas y franjas.
2. **Evaluación geométrica en 3D `(x, z, L)` con simetría:**
   - En vez de repetir una caja, cada capa horizontal `L` calcula su corte transversal real (fuselaje ahusado, alas inclinadas en ángulo `wingAngle`, cilindros de motor, cúpulas).
3. **Contorno oscuro automático de 1 px (2 pasadas sobre matriz `grid[z][x]`):**
   - Es el truco más importante para que el Sprite Stacking se vea ultra nítido en 360°:
     - **Pasada 1 (Silueta):** cada celda vacía adyacente a una celda ocupada (4-vecinos) se pinta con el color de contorno (`#161f2c`).
     - **Pasada 2 (Relleno):** se pintan encima los colores de armadura, paneles y detalles.
4. **Sombreado por altura + acentos sin `PointLight` extra:**
   - Capas superiores: tonos claros/especulares (`#eef4fa`, `#cfdbe8`).
   - Capas medias: tono base (`#a6b7ca`).
   - Capas inferiores: sombra profunda/AO (`#6c7f96`).
   - Detalles emisivos (cabina, luces, postquemadores): colores brillantes de alto contraste sin añadir luces dinámicas.
5. **Filtrado de capas vacías + centrado del pivote:**
   - Solo agregar al arreglo `slices` las capas que tengan al menos 1 píxel ocupado (evita *draw calls* y memoria VRAM desperdiciada).
   - Desplazar el grupo verticalmente (`stack.position.y = -(activeSlices * layerStep) * 0.5`) para que el alabeo (*banking*), cabeceo y giro 360° pivoten sobre el centro real del objeto.
6. **Anclaje visual y VFX ligeros:**
   - **Sombra proyectada** directamente en el suelo (`y = 0.03`), escalando y reduciendo opacidad según la altitud.
   - **Anillo punteado pixel-art** (`CanvasTexture` + `NearestFilter`) girando en sentido contrario.
   - **Pool reutilizable** de partículas de humo/escape (`BoxGeometry` sin nuevas asignaciones por frame).

## 2. Parámetros Verificados en `work-gamePK`

| Parámetro | Valor en la Nave (`v287`–`v289`) | Recomendación General |
| :--- | :--- | :--- |
| Resolución de corte | `56 × 64` px | `20×38` autos · `32×34` edificios · `56×64` naves héroe |
| Capas activas | `28` (`L05..L32` tras filtrar vacías) | `18–36` capas activas |
| `layerStep` | `0.068` | ≈ `width / pixelWidth` (para proporción cúbica voxel) |
| `alphaTest` | `0.45` | `0.40`–`0.50` |
| `transparent` | `false` | **Siempre `false`** (evita z-sorting y caída de FPS) |
| `magFilter` / `minFilter` | `THREE.NearestFilter` | **Siempre `NearestFilter`** |
| `generateMipmaps` | `false` | **Siempre `false`** |
| Contorno (`pal.out`) | `#161f2c` (1 px 4-vecinos) | Usar un tono frío/oscuro coherente con la paleta |

## 3. Plantilla Reutilizable en JavaScript (`engine/world_25d_engine.js`)

```javascript
function buildOutlinedSpriteStack(W, H, totalLayers, midX, paintLayerFn, outlineColor = "#161f2c") {
  const slices = [];
  for (let L = 0; L < totalLayers; L++) {
    const grid = Array.from({ length: H }, () => new Array(W).fill(null));
    const setP = (x, z, col) => {
      const ix = Math.round(x), iz = Math.round(z);
      if (ix >= 0 && ix < W && iz >= 0 && iz < H) grid[iz][ix] = col;
    };
    const setSym = (dx, z, col) => {
      setP(midX + dx, z, col);
      setP(midX - dx, z, col);
    };

    // Dibujar geometría transversal de la capa L sobre `grid`
    paintLayerFn(L, { setP, setSym, grid, W, H, midX });

    // Verificar si la capa tiene contenido (evita capas vacías)
    let hasAny = false;
    for (let z = 0; z < H && !hasAny; z++) {
      for (let x = 0; x < W; x++) {
        if (grid[z][x]) { hasAny = true; break; }
      }
    }
    if (!hasAny) continue;

    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");

    // Pasada 1: Contorno automático de 1 px alrededor de la silueta expuesta
    ctx.fillStyle = outlineColor;
    for (let z = 0; z < H; z++) {
      for (let x = 0; x < W; x++) {
        if (grid[z][x]) continue;
        const adj =
          (x > 0 && grid[z][x - 1]) ||
          (x < W - 1 && grid[z][x + 1]) ||
          (z > 0 && grid[z - 1][x]) ||
          (z < H - 1 && grid[z + 1][x]);
        if (adj) ctx.fillRect(x, z, 1, 1);
      }
    }

    // Pasada 2: Relleno de armadura / detalles pixel art
    for (let z = 0; z < H; z++) {
      for (let x = 0; x < W; x++) {
        if (grid[z][x]) {
          ctx.fillStyle = grid[z][x];
          ctx.fillRect(x, z, 1, 1);
        }
      }
    }
    slices.push(c);
  }
  return slices;
}

// Montar en escena usando el helper integrado de work-gamePK:
const slices = buildOutlinedSpriteStack(56, 64, 38, 27.5, (L, { setSym }) => {
  // ...tu geometría 3D por capa L...
});
const stack = PG1_WORLD_25D.createSpriteStack360(slices, {
  width: 5.4,
  depth: 6.2,
  layerStep: 0.068,
  alphaTest: 0.45
});
stack.position.y = -(slices.length * 0.068) * 0.5; // Pivote centrado para banking/giro 360°
```

## 4. Checklist de Verificación (Evitar Bugs de Capa)

- [ ] **Auditoría de capas en Node:** comprobar que `slices.length > 0`, que ninguna capa está vacía y que la distribución de píxeles es simétrica antes de empaquetar.
- [ ] **Prueba en vivo del builder:** ejecutar la función de construcción de zona en Node con un *stub* mínimo de `THREE`/`document` para detectar cualquier `ReferenceError` antes de subir a GitHub.
- [ ] **Presupuesto térmico iPad Pro M1:** mantener `transparent: false`, `generateMipmaps: false`, `NearestFilter`, `DPR <= 1.2`, cero `backdrop-filter: blur` sobre WebGL y `THREE.InstancedMesh` cuando se repita el mismo modelo muchas veces (como el anillo de árboles de Villa Oeste).

## 5. Referencia en el Repositorio

- Implementación real de la nave: `engine/world_25d_engine.js` → `buildStarfighterStackSlices()` y `_updateWestLabShip()`.
- Helper base: `engine/world_25d_engine.js` → `PG1_WORLD_25D.createSpriteStack360(slices, opts)`.
- Guía complementaria en Google Drive: [Guía Técnica: Sprite Stacking 360° (Capas Pixel Art 3D) para work-gamePK](https://docs.google.com/document/d/1qskTWyhHn0Rn9IgIN6PksBzoyQLnAItCvxyC16_IbPI/edit).
