# Especificación Técnica del Sistema HD-2D / 2.5D: Entorno, Iluminación, Sombras y Colisión Geométrica Automatizada

Este documento define de forma integral la arquitectura visual, física y de renderizado para construir un mundo 2.5D cohesivo (estilo HD-2D / Pixel Art en 3D) conectado con nuestro motor actual (`world_25d_engine.js`, `farm_assets_25d.js`, `farm_shadows_25d.js`). Cubre desde la atmósfera lumínica y el anclaje de sombras hasta el pipeline automatizado de colisiones, descomposición convexa, corte por altura y ordenamiento UV sin fragmentar sprites.

---

## 1. Principios de Cohesión Visual (Dirección de Arte HD-2D)

Para que el terreno, los edificios, la vegetación, los personajes y las sombras se sientan parte de un mismo mundo conectado (como en la referencia visual de Pueblo Villa/Littleroot HD-2D), todos los elementos deben compartir cinco reglas globales:

1. **Un solo vector solar global:** Todas las luces direccionales, sombras proyectadas y brillos especulares responden al mismo ángulo de sol (por ejemplo, luz cálida rasante desde arriba-izquierda o arriba-derecha).
2. **Contraste cálido/frío entre luz y sombra:** La luz directa del sol y los faroles usan tonos cálidos dorados/ámbar, mientras que el relleno ambiental del cielo usa tonos azulados/pizarra fríos para que las sombras nunca se vean negras ni planas.
3. **Suelo orgánico y transiciones suaves:** El césped, la tierra y el empedrado no usan repeticiones espejadas evidentes; incorporan bordes orgánicos, micro-detalles (piedritas, florecitas, matas) y respuesta de brillo en zonas húmedas o iluminadas por faroles.
4. **Jerarquía de enfoque (Tilt-Shift / Profundidad de campo):** El primer plano cercano a la cámara (tejados inferiores, copas bajas) y el fondo lejano tienen un desenfoque suave, manteniendo la franja jugable intermedia (personaje, NPCs, arbustos, entradas) totalmente nítida.
5. **Anclaje físico al píxel:** Ningún sprite flota. La base visual del objeto coincide con su plano de contacto en `z = 0`, su sombra nace pegada a su borde inferior y su hitbox refleja el volumen real del objeto a la altura del personaje.

---

## 2. Sistema de Iluminación, Atmósfera y Sombras

### 2.1 Capas de Iluminación (Three.js / WebGL)

| Capa | Tipo | Color / Parámetros | Función en la escena |
| :--- | :--- | :--- | :--- |
| **Luz Solar (`DirectionalLight`)** | Direccional | Cálido dorado `#ffdca8` · Intensidad `1.15–1.35` | Define el volumen de fachadas, copas de árboles y dirección de sombras |
| **Luz Ambiental de Cielo (`HemisphereLight`)** | Hemisférica | Cielo `#9ec5ff` / Suelo `#3b4d36` · Intensidad `0.65–0.85` | Tiñe las zonas en sombra de azul/verde frío natural sin empastar |
| **Luces Puntuales Locales (`PointLight` / Emisivo)** | Puntual | Ámbar `#ffaa44` · Radio `3.5–5.5` u · Decaimiento `2` | Faroles junto a puertas, ventanas encendidas, antorchas y carteles |
| **Niebla Atmosférica (`FogExp2`)** | Exponencial | Tinte según hora/estación · Densidad `0.010–0.016` | Suaviza el horizonte y separa planos lejanos |
| **Bloom / Glow Selectivo** | Post-proceso | Umbral alto (`> 0.85`) · Intensidad `0.35–0.55` | Halo cálido alrededor de faroles, ventanas y efectos mágicos/ataques |

### 2.2 Efecto Tilt-Shift (Profundidad de Campo HD-2D)

Para lograr la sensación de maqueta viva sin perder nitidez en el pixel art central:
- **Banda focal (`focusY`):** Centrada en la coordenada de pantalla del jugador (`~45%–58%` de la altura).
- **Zona nítida:** `±18%` alrededor del centro focal sin desenfoque (`blur = 0`).
- **Gradiente superior e inferior:** Desenfoque progresivo hacia el borde superior (árboles lejanos/horizonte) y el borde inferior (tejados o vallas en primer plano).
- **Regla de pixel art:** El muestreo de texturas de sprites mantiene `NearestFilter` (`imageSmoothingEnabled = false`) antes del pase de profundidad de campo para conservar los píxeles definidos.

### 2.3 Sombras Proyectadas por Silueta (Sin Cajas Cuadradas)

El `shadowMap` estándar sobre planos con `alphaTest` genera rectángulos rígidos. El sistema de sombras por silueta (`farm_shadows_25d.js`) resuelve esto en preproceso:

1. **Extracción de silueta:** Se toma el sprite RGBA original, se conservan únicamente los píxeles con alfa `> 0`, se rellenan en negro/gris pizarra (`#16202a`) y se descarta el color original.
2. **Suavizado (Feathering):** Se aplica un desenfoque gaussiano leve (`1.5–2.5 px`) sobre la máscara de silueta para suavizar bordes sin perder la forma del objeto (copa del árbol, silueta de Dawn, perfil de roca o arbusto).
3. **Proyección y cizallamiento (Shear) en el plano `y = 0.02`:**
   - Se inclina la sombra siguiendo el vector solar global `(shearX, shearZ)`.
   - Se ajusta la opacidad (`0.28–0.42`) para que el césped o camino sigan visibles debajo.
4. **Anclaje exacto del pie del sprite:**
   - **Objetos altos (árboles, casas, postes):** La parte inferior de la sombra se ancla exactamente en la base inferior del tronco/fachada: `z_shadow = z_obj - shadowHeight * 0.42`.
   - **Objetos compactos (rocas, arbustos, personaje):** Se compacta la escala vertical (`scaleZ` reducido) y se centra ligeramente bajo el borde inferior de píxeles (`z_shadow = z_obj - shadowHeight * 0.30`) para eliminar cualquier efecto de flotación.

### 2.4 Desvanecimiento por Oclusión de Cámara (Occlusion Fade)

- **Objetos altos (`objH >= 3.2` unidades, como árboles y edificios):** Si se interponen en el rayo entre la cámara y el jugador (o entre la cámara y los Pokémon en batalla), su opacidad baja suavemente a `0.28–0.35`.
- **Objetos bajos (arbustos, flores, vallas bajas, rocas):** Nunca se desvanecen en exploración para mantener la lectura espacial intacta.
- **Sprites de combate:** Excluidos del fade para garantizar visibilidad total de ambos Pokémon durante ataques y turnos.

---

## 3. Pipeline Automatizado de Colisión 2.5D y Capas de Profundidad

### 3.1 Principio Rector: IA para Semántica, Algoritmos para Coordenadas

Pedir directamente a un modelo de IA que devuelva coordenadas de píxeles para hitboxes falla sistemáticamente porque la IA no posee regla métrica en pantalla: desplaza vértices, sella arcos transitables como si fueran muros sólidos, crea muros invisibles en paredes diagonales isométricas y rompe el orden de profundidad en pilares.

**División de responsabilidades:**
- **IA Multimodal:** Únicamente observa la imagen anotada con IDs y selecciona un **template estructural discreto** (enum). Cero números de coordenadas.
- **Algoritmos Geométricos:** Toman el template seleccionado + la máscara alfa del sprite + la matriz de cámara calibrada y calculan **el 100% de las coordenadas, polígonos convexos, cortes por altura y tiras UV** de forma determinista y reproducible.

```text
[1. Calibración Afín de Cámara] ──► [2. Clasificación SoM por IA] ──► [3. Contorno + TLS + RDP]
                                                                                 │
[6. Auto-Test Headless 32 Dir.] ◄── [5. Corte 3D por Altura + UV Strip Y-Sort] ◄── [4. Descomposición Cóncava]
```

---

### 3.2 Paso 1 — Calibración de Cámara Afín Paralela (`Parallel Affine Camera`)

En una proyección 2.5D top-down o isométrica paralela, cualquier punto 3D `(x, y, z)` del mundo se proyecta a coordenadas 2D de pantalla `p_2D` mediante la ecuación afín:

$$p_{2D} = p_0 + x \cdot e_x + y \cdot e_y + z \cdot e_z$$

Donde:
- $p_0$: Origen de referencia del sprite en pantalla.
- $e_x = (1, 0)$: Vector unitario del eje horizontal en el suelo.
- $e_y = (0, s_y)$: Vector de profundidad en el suelo, donde $s_y$ es la razón de achatamiento de elipse (ejemplo calibrado: **$s_y = 0.411$**).
- $e_z = (0, -s_z)$: Vector de elevación vertical hacia arriba en pantalla, donde $s_z$ es la razón de alzado frontal (ejemplo calibrado: **$s_z = 0.871$**).

**Procedimiento de calibración:**
1. Se utilizan **5 objetos estándar de calibración** con geometría conocida (anillo/pozo circular, caja de madera, bloque cúbico de piedra, barril y cilindro).
2. Se mide la relación ancho/alto de la base elíptica para fijar $s_y$, y la altura aparente de la cara frontal respecto a la profundidad para fijar $s_z$.
3. **Calibración única por proyecto:** Mientras la inclinación de cámara no cambie, $(s_y, s_z)$ aplica exactamente igual a todo edificio, mueble, árbol o ruina del juego.

---

### 3.3 Paso 2 — Clasificación Estructural con Set-of-Mark (SoM)

Para eliminar errores de coordenadas de la IA, sobre el sprite original se superponen marcadores numéricos amarillos (`[1], [2], ..., [N]`) en sus bordes, columnas, arcos y bases. La IA solo responde una opción discreta de catálogo:

| Código | Template Estructural | Casos de uso típicos |
| :--- | :--- | :--- |
| **A** | **Prisma Sólido (`Prism`)** | Cajas, casas cerradas, rocas, fuentes cuadradas, muros rectos |
| **B** | **Portal de Arco / Doble Pilar (`Arch Portal`)** | Arcos de piedra, puertas de muralla, puentes altos, pérgolas |
| **C** | **Huella Cóncava (`Concave L / U / T / C`)** | Sillones en L, barras en U, muros en T, corrales o patios en C |
| **D** | **Base Circular / Elíptica (`Ellipse`)** | Pozos, fuentes circulares, árboles gruesos, columnas cilíndricas |

> **Regla estricta:** La salida de la IA es únicamente `{ id, template: "A" | "B" | "C" | "D", regionIds: [...] }`. Nunca emite coordenadas `(x, y)`.

---

### 3.4 Paso 3 — Ajuste de Borde Inferior: Contorno + TLS + RDP

Para evitar tanto las cajas rectangulares que crean muros invisibles en esquinas diagonales como el ruido escalonado píxel por píxel:

1. **Extracción del contorno inferior:** Para cada columna `x` dentro de la región de base, se detecta el píxel sólido más bajo (`alpha > alphaThreshold`), generando el perfil inferior bruto (por ejemplo, ~42 puntos en escalera por cada lado de una puerta de castillo).
2. **Ajuste de recta por Mínimos Cuadrados Totales (`TLS` — Total Least Squares):**
   - A diferencia de la regresión ordinaria (que solo minimiza el error vertical $\Delta y$), **TLS** minimiza la distancia **perpendicular** ortogonal de los píxeles a la recta, ajustando con precisión paredes diagonales o chaflanes sin invadir el espacio transitable.
3. **Simplificación de vértices con Ramer–Douglas–Peucker (`RDP`):**
   - Se podan los micro-escalones del pixel art usando una tolerancia $\varepsilon$ (típicamente `1.0–1.8 px`).
   - Resultado verificado: **42 puntos ruidosos → 9 vértices limpios** totalmente ceñidos a la pared de piedra.

---

### 3.5 Paso 4 — Descomposición Convexa por Línea de Barrido (`Scanline Convex Decomposition`)

Motores físicos 2D/3D (Godot, Box2D, Three.js SAT) rechazan o fallan con polígonos cóncavos arbitrarios. Cuando el template es tipo **C (`L / U / T / C`)**:

1. Se barre el polígono fila por fila (`y` de arriba hacia abajo) calculando la curva de ancho horizontal en tiempo real $w(y)$ (span horizontal).
2. Se detectan saltos bruscos de ancho: si $|\Delta \text{span}(y)| > \text{tol}$ (por ejemplo, un cambio del 34% al terminar el brazo horizontal de una barra en L), se inserta un plano de corte horizontal exactamente en esa coordenada `y`.
3. El polígono cóncavo queda dividido automáticamente en sub-bloques **100% convexos** (`Convex #1`, `Convex #2`, ...), manteniendo el área interior cóncava completamente transitable sin intervención manual.

| Topología | Ejemplos en el mundo | Resultado de división |
| :--- | :--- | :--- |
| **L** | Barra de taberna, valla en esquina | 2 bloques convexos |
| **U** | Mostrador envolvente, muelle | 3 bloques convexos |
| **T** | Muro con contrafuerte, cruce | 2–3 bloques convexos |
| **C** | Patio semicerrado, corral | 3–4 bloques convexos |

---

### 3.6 Paso 5A — Reconstrucción Volumétrica 3D y Corte por Altura del Personaje

Un objeto con arco o voladizo no puede representarse con una sola huella 2D plana:

1. Usando las ecuaciones afines del Paso 1 ($s_y, s_z$), se proyecta la silueta hacia atrás para reconstruir un volumen 3D aproximado $V(x, y, z)$ desde el suelo $z = 0$ hasta la altura total del objeto (ejemplo: arco transitable de `96 px`, dintel en `86–89 px`, pilar sólido de `84 px`).
2. Se toma como referencia la altura del personaje jugable:
   - Altura de paso / escalón (`stepHeight`): `0 px – 6 px`
   - Altura del cuerpo del personaje (`charHeight`): `6 px – 44 px`
3. Se corta el volumen $V(x, y, z)$ en dos zonas funcionales proyectadas al plano 2D ($\pi_{xy}$):

- **Layer 1 — Zona de Colisión Caminable (`Ω_move`):**
  $$\Omega_{\text{move}} = \pi_{xy}\big(V \cap [6, 44]\big)$$
  Corta únicamente la base de los dos pilares y muros sólidos que chocan con el cuerpo del jugador, dejando el vano central del arco **100% libre y transitable**.

- **Layer 2 — Zona de Oclusión Superior (`Ω_top`):**
  $$\Omega_{\text{top}} = \pi_{xy}\big(V \cap (44, +\infty)\big)$$
  Extrae automáticamente la parte superior (dinteles, tejados, ramas altas) que siempre debe dibujarse **por encima** de la cabeza del personaje.

---

### 3.7 Paso 5B — Ordenamiento por Tiras UV Verticales (`UV Strip Y-Sort`)

Si un arco completo tiene una sola línea base $Y_{\text{base}}$, al pasar por dentro el jugador queda o completamente delante o completamente detrás de todo el arco (atravesando visualmente una columna). Para evitar que el artista tenga que trocear manualmente el PNG en múltiples archivos:

1. Se mantiene **1 sola imagen intacta** en disco (si el artista modifica el sprite, no hay que volver a recortar nada).
2. En tiempo de render, el objeto se dibuja mediante **3 ventanas UV (`Polygon2D` o planos con `uvOffset/uvRepeat`)** que comparten la misma textura pero tienen reglas de profundidad independientes:

| Tira | Rango UV horizontal | Regla de profundidad / Z-Index | Comportamiento al cruzar el arco |
| :--- | :--- | :--- | :--- |
| **1. Pilar Trasero (`YSortSlice_0`)** | `u ∈ [0.00, 0.40]` | Línea base alta (`Y_back = 138`) | Como $Y_{\text{jugador}} > Y_{\text{back}}$, el pilar trasero queda detrás del jugador |
| **2. Dintel del Arco (`LintelSlice_1`)** | `u ∈ [0.40, 0.61]` | Capa fija superior (`z_index = +1` / `Ω_top`) | El dintel suspendido siempre cubre la cabeza del jugador |
| **3. Pilar Delantero (`YSortSlice_2`)** | `u ∈ [0.61, 1.00]` | Línea base baja (`Y_front = 178`) | Como $Y_{\text{jugador}} < Y_{\text{front}}$, el pilar delantero cubre limpiamente al jugador |

---

### 3.8 Paso 6 — Auto-Verificación Headless Multi-Dirección (`32 Direcciones`)

Antes de aceptar la geometría generada para un asset, un validador sin interfaz gráfica (headless) ejecuta pruebas simuladas de movimiento (`move_and_collide` / barrido de círculo contra polígonos):

1. Coloca un colisionador de jugador alrededor de cada acceso esperado (entradas de arcos, esquinas L/U, bordes de fuentes).
2. Lanza sondeos de movimiento en **32 direcciones radiales** (`360° / 32 = 11.25°` por rayo).
3. Verifica automáticamente dos invariantes:
   - **Cero muros invisibles:** Los rayos dirigidos hacia el centro de vanos/puertas (`Ω_move` vacío) deben avanzar sin colisión.
   - **Cero traspasos (clipping):** Los rayos dirigidos contra pilares, muros y bases sólidas deben detenerse exactamente en el borde TLS+RDP.
4. Marca cualquier asset que falle para revisión manual; en pruebas prácticas, **más del 90% queda listo para producción de forma automática**.

---

## 4. Contrato de Datos y Estructura en GitHub

### 4.1 Esquema JSON de Metadata por Prop (`props_collision_manifest.json`)

Cada sprite del mundo puede acompañar su archivo `.png` con una entrada determinista generada por el pipeline:

```json
{
  "assetId": "stone_arch_gate_01",
  "texture": "./assets/props/stone_arch_gate_01.png",
  "imageSize": { "w": 192, "h": 144 },
  "affineBasis": {
    "sy": 0.411,
    "sz": 0.871
  },
  "template": "ARCH_PORTAL",
  "characterRef": {
    "stepPx": 6,
    "heightPx": 44
  },
  "omegaMove": [
    {
      "id": "left_pillar_convex",
      "pointsPx": [[18, 128], [62, 128], [62, 142], [18, 142]]
    },
    {
      "id": "right_pillar_convex",
      "pointsPx": [[130, 128], [174, 128], [174, 142], [130, 142]]
    }
  ],
  "omegaTop": {
    "minZPx": 44,
    "boundsPx": [60, 12, 132, 76]
  },
  "uvSlices": [
    { "name": "YSortSlice_0", "uRange": [0.0, 0.40], "yBaselinePx": 138, "alwaysTop": false },
    { "name": "LintelSlice_1", "uRange": [0.40, 0.61], "yBaselinePx": null, "alwaysTop": true, "zOffset": 1 },
    { "name": "YSortSlice_2", "uRange": [0.61, 1.00], "yBaselinePx": 178, "alwaysTop": false }
  ],
  "shadow": {
    "type": "feathered_silhouette",
    "anchorMode": "base_edge",
    "anchorFactor": 0.42,
    "opacity": 0.34,
    "shear": [0.35, 0.18]
  },
  "selfCheck": {
    "directionsTested": 32,
    "passed": true
  }
}
```

### 4.2 Estructura Recomendada en el Repositorio

```text
work-gamePK/
├── index.html                        # Entrada principal (cámaras, canvas, HUD)
├── sw.js                             # Service Worker (caché versionado)
├── docs/
│   └── HD2D_25D_WORLD_SYSTEM_SPEC.md # Esta especificación técnica completa
├── data/
│   ├── farm_assets_25d.js            # Texturas base, suelo 1024x1024, Dawn, arbustos 16f
│   ├── farm_shadows_25d.js           # Siluetas suavizadas precalculadas
│   └── props_collision_manifest.json # Hitboxes TLS+RDP, Ω_move, Ω_top y UV slices
├── js/
│   ├── world_25d_engine.js           # Motor 2.5D: iluminación, oclusión, batalla y física
│   ├── collision_pipeline.js         # Módulo runtime: lectura de Ω_move, convexos y UV slices
│   └── ...
└── tools/
    ├── calibrate_affine.py           # Paso 1: calibración s_y y s_z con 5 objetos
    ├── fit_collision_tls_rdp.py      # Pasos 2–5: máscara alfa, TLS, RDP, scanline y UV slices
    └── verify_32_dirs.js             # Paso 6: auto-test headless en 32 direcciones
```

---

## 5. Checklist de Implementación Paso a Paso en Nuestro Motor Web (Three.js)

1. **Estabilizar la calibración afín (`s_y`, `s_z`)** de la cámara 2.5D en `world_25d_engine.js` para que la inclinación de cámara y la proporción vertical de sprites compartan una constante global única.
2. **Migrar colisiones circulares/AABB simples a polígonos convexos `omegaMove`:** reemplazar el radio genérico de casas, vallas y árboles por pruebas círculo-vs-polígono convexo (SAT) leídas de `props_collision_manifest.json`.
3. **Activar `uvSlices` en arcos, puertas de casas y árboles con copa amplia:** usar 3 sub-planos en Three.js que apunten a la misma `THREE.Texture` usando `map.offset.x` y `map.repeat.x`, ordenando cada tira por su `yBaselinePx` o `alwaysTop`.
4. **Conectar iluminación HD-2D unificada:** añadir `PointLight` suaves + halos aditivos en faroles y ventanas, mantener `HemisphereLight` fría + `DirectionalLight` cálida y ajustar el pase de Tilt-Shift para desenfocar solo los extremos superior e inferior de la vista de exploración.
5. **Integrar `verify_32_dirs.js` en pruebas de Node:** antes de publicar cada nueva zona o mapa, correr la simulación headless de 32 direcciones sobre todos los props colocados para garantizar cero bloqueos en entradas y cero traspasos en esquinas.
