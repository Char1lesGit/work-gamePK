# Cómo crear mundos infinitos en videojuegos (Papertrails vs. Cloud Pass)

Documentación completa extraída de las 13 láminas de `@Kelly的科研日常` (*如何做出游戏里的无限世界 — 两种做法 | 附开源 skill 和提示词思路*), orientada a desarrollo web 3D (**Three.js**) y prompts para asistentes de código con IA.

---

## 1. Los dos proyectos de referencia (Láminas 01–03)

- **Papertrails** (autor: **Shikhar**): juego de exploración con estética de papel (*papercraft* / libro *pop-up*). Puedes caminar en cualquier dirección sin fin. Tanto el código del juego como su *skill* son **open source**.
- **Cloud Pass** (autor: **Meng To**, construido con **ThreeUI / Three.js**): escena web 3D donde el personaje avanza en moto por una carretera de montaña infinita. El código completo es de pago, pero sus técnicas clave se publicaron como *skills* **open source**.

Como la memoria no puede almacenar un mundo infinito, ambos proyectos resuelven el problema con **arquitecturas opuestas**:

1. **Generar sobre la marcha (`边走边造`):** se crean bloques nuevos allá donde camina el jugador (*Papertrails*, *Minecraft*). El mundo realmente no tiene fin.
2. **Bucle en el sitio (`原地循环`):** solo existen unos pocos tramos de camino y paisaje que se reciclan en bucle frente a la cámara (*Cloud Pass*). El jugador casi no avanza en coordenadas reales.

---

## 2. Enfoque 1: Generar sobre la marcha — *Papertrails* (Láminas 04–07)

### 2.1 Semilla + Coordenadas: por qué al volver atrás el mapa sigue igual (`04/13`)
- Al iniciar un mundo se fija un número **semilla** (*seed*, por ejemplo `7` por defecto en *Papertrails*, o `42`).
- El mundo se divide en bloques (*chunks*) de **`8×8` celdas**.
- Cada bloque se calcula determinísticamente a partir de **`semilla + coordenada del bloque (columna, fila)`**.
- Si cambias la semilla, cambia todo el mapa; si regresas a la misma coordenada con la misma semilla, el bloque se regenera idéntico.
- **Idea de prompt:** *"No pre-construyas todo el mapa: divide el mundo en bloques de `8×8` celdas; el contenido de cada bloque se calcula únicamente a partir de la semilla y las coordenadas de ese bloque; con la misma semilla debe regenerarse exactamente igual."*

### 2.2 Líneas fronterizas compartidas: por qué ríos y caminos conectan (`05/13`)
- La frontera entre dos bloques vecinos (bloque A a la izquierda, bloque B a la derecha) es una **línea compartida** que no ocupa celdas.
- Al generar cualquiera de los dos bloques, el **primer paso** es calcular por qué fila/columna de esa línea cruza el río o camino usando **`semilla + posición de la línea`**.
- Como ambos bloques calculan exactamente la misma línea con los mismos valores, obtienen el mismo punto de cruce (ej. fila 3) y encajan sin cortes.
- **Idea de prompt:** *"Al generar cada bloque, calcula primero sus líneas fronterizas: el punto por donde el río y el camino cruzan la frontera se calcula únicamente con la semilla y la posición de esa línea, para que dos bloques vecinos generados por separado siempre conecten."*

### 2.3 Orden de generación en 3 pasos (`06/13`)
Todo bloque se construye siguiendo este orden estricto (usando siempre la misma semilla):
1. **Calcular las 4 líneas fronterizas** para fijar dónde entran y salen ríos y caminos.
2. **Conectar entradas y salidas** dentro del bloque (ríos y caminos por separado, en una sola pasada, para evitar cortes internos).
3. **Rellenar las celdas restantes** aplicando reglas fijas de diseño (bosques en grupos, casas junto al camino); la semilla solo elige qué variante permitida va en cada celda.
- **Idea de prompt:** *"Orden de generación de un bloque: calcula primero los puntos de entrada/salida en las 4 fronteras, luego conéctalos dentro del bloque y finalmente rellena el resto de las celdas. Cada elección en estos tres pasos se calcula con la semilla."*

### 2.4 Anillo 3D *pop-up* y límite de rendimiento (`07/13`)
- El área amplia alrededor del jugador ya está generada, pero se renderiza primero como **textura plana 2D** sobre el suelo.
- Solo un radio de **~3 celdas alrededor del personaje** (sesgado hacia el frente, hacia donde mira/camina) **se levanta en 3D**; lo que queda 2–3 celdas atrás **vuelve a doblarse plano**.
- **Control de FPS:** se limita a un máximo de **6 bloques/elementos levantándose por frame** para evitar tirones al caminar.
- **Idea de prompt:** *"Convierte la aparición de elementos en una animación atractiva: solo levanta en 3D el anillo alrededor del personaje y dobla de vuelta al suelo lo que queda atrás. Donde aún no se levanta, imprime primero un plano 2D; nunca hagas aparecer objetos de la nada."*

---

## 3. Enfoque 2: Bucle en el sitio — *Cloud Pass* (Láminas 08–10)

### 3.1 Pool circular de 6 tramos (`08/13`)
- La carretera y la vegetación cercana constan de solo **6 segmentos**.
- En cuanto un segmento sale por detrás de la cámara, se **mueve al frente** para empalmar con el tramo más lejano.
- El **odómetro (metros recorridos), el giro de las ruedas y la posición de la vegetación** se calculan con la **misma distancia acumulada** para mantener coherencia visual.
- **Idea de prompt:** *"No mantengas cargado lo que no se ve; muévelo al frente y reutilízalo: crea solo 6 tramos de camino; en cuanto uno quede detrás de la cámara, muévelo al frente para conectarlo. Distancia recorrida, ruedas y vegetación deben calcularse con la misma distancia acumulada."*

### 3.2 Paralaje de profundidad: lo cercano rápido, lo lejano lento (`09/13`)
- A igual desplazamiento, los objetos **10 veces más cerca** de la cámara se mueven **~10 veces más rápido** en pantalla que los objetos lejanos.
- El fondo lejano (montañas y castillo) da una vuelta suave cada **140 segundos** volviendo al punto inicial, manteniendo la silueta del castillo siempre al frente.
- **Verificación lateral:** revisar solo desde atrás del vehículo oculta errores de profundidad; conviene girar la cámara **hacia un costado** para comprobar que la hierba cercana pasa rápido mientras las montañas apenas se mueven.
- **Idea de prompt:** *"Agrupa el castillo y las montañas lejanas y regula su velocidad en pantalla según la distancia. Verifica el resultado desde una vista lateral: los árboles cercanos deben desplazarse mucho más rápido que los tejados lejanos."*

### 3.3 Polen, nubes e iluminación en bucle (`10/13`)
- Las partículas de polen solo circulan en un **tramo corto frente a la cámara**; cuando pasan detrás, vuelven al frente.
- En **ambos extremos** de ese tramo, las partículas **se desvanecen suavemente** (*fade in / fade out*) para ocultar el reciclaje.
- Las nubes se desplazan siguiendo la **dirección del viento** (independientes del camino), y tanto nubes como polen comparten la **misma fuente de luz solar**, permitiendo cambiar entre **Día, Amanecer, Atardecer y Noche** sobre el mismo tramo.
- **Idea de prompt:** *"Coloca las costuras del bucle donde no se noten: el polen solo circula en un tramo delante de la cámara y se desvanece suavemente en ambos extremos. Las nubes se mueven según el viento, sin depender del camino."*

---

## 4. Comparativa y cuándo elegir cada enfoque (Láminas 11 y 13)

| Criterio | Generar sobre la marcha (*Papertrails*) | Bucle en el sitio (*Cloud Pass*) |
| :--- | :--- | :--- |
| **Dirección de movimiento** | Cualquier dirección | Solo hacia adelante |
| **Al volver atrás** | El mapa sigue igual | No hay camino de regreso |
| **Paisaje** | Siempre nuevo | Se repiten los mismos tramos |
| **Complejidad principal** | Reglas procedurales y costuras entre bloques | Costuras del reciclaje y sensación de velocidad |
| **Ideal para** | Exploración, paseo, agricultura (*Minecraft*) | Conducción, parkour, *endless runners*, fondos web |

- **Combinación híbrida:** se pueden mezclar ambos en el mismo proyecto: terreno generado sobre la marcha abajo, y nubes/partículas en bucle en el cielo.
- **Prompt para decidir:** *"Quiero hacer un juego de [género] donde el jugador principalmente [acción]. Dime primero si conviene usar generación sobre la marcha o bucle en el sitio, y por qué."*

---

## 5. Skills Open Source mencionados (Lámina 12)

Compatibles con **Claude Code, Codex, Cursor** y asistentes similares:

1. **`papercraft`** *(Shikhar)*: escenarios y juegos con estética de libro *pop-up* de papel + generación de mundos infinitos. *(El código fuente completo de Papertrails también es open source).*
2. **`endless-riding-parallax`** *(Meng To)*: reciclaje de tramos de camino y paralaje cerca-rápido / lejos-lento.
3. **`ride-particles-and-clouds`** *(Meng To)*: sistema de partículas (polen), nubes e iluminación.
4. **`scroll-fisheye-dolly-zoom`** *(Meng To)*: cámara *dolly zoom* / ojo de pez controlada con scroll.

*(Nota: el código fuente completo de Cloud Pass forma parte del contenido de pago de ThreeUI, aparte de estos skills).*

- **Prompt de uso:** *"Usando el skill `papercraft`, crea un mundo de arte en papel con temática de [tema] donde puedas caminar sin fin en cualquier dirección."*
