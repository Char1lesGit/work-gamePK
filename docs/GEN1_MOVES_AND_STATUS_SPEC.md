# Catálogo Completo de Movimientos y Estados — Pokémon Gen 1 (`work-gamePK`)

Referencia técnica lista para GitHub con los **165 movimientos introducidos en la Generación 1** (Físicos, Especiales y de Estado), diseñada para corregir el comportamiento de **Bosque Asuris (combate por turnos)** y **Arena 2D** en `work-gamePK`.

> **Fuente verificada:** [Pokémon moves from Generation 1 — Pokémon Database](https://pokemondb.net/move/generation/1). Nota: Pokémon Database refleja ajustes modernos de tipo/poder/precisión (por ejemplo, `Bite` figura como `Dark` y `Leech Life` con poder `80`). Para mantener consistencia canónica de Gen 1 puro en `work-gamePK`, se señala en la columna de efecto donde aplique.

## 1. Resumen Estadístico Exacto

- **Total de movimientos Gen 1:** **165**
- **Physical (Físicos):** 75
- **Special (Especiales):** 35
- **Status (Estado — SIN daño directo):** **55**

| Tipo | Cantidad |
| --- | ---: |
| Normal | 74 |
| Psychic | 15 |
| Grass | 10 |
| Fighting | 9 |
| Water | 9 |
| Poison | 8 |
| Flying | 7 |
| Ground | 6 |
| Ice | 6 |
| Electric | 5 |
| Fire | 5 |
| Bug | 4 |
| Ghost | 3 |
| Rock | 2 |
| Dark | 1 |
| Dragon | 1 |

## 2. Reglas de Implementación para `work-gamePK` (Cero `0 daño` en Estado)

Antes de ejecutar daño en `executeMove()` (Bosque Asuris) o `_eaApplyTypedDamage()` (Arena 2D), el motor **debe** ramificar por `category` (`Physical`, `Special`, `Status`) y **no** por `power === 0`:

| Categoría | ¿Resta HP directo? | Texto en `#batLog` / Badge | Animación / Game Feel | Audio (`PG1_WORLD_25D._gen1Sfx`) |
| --- | :---: | --- | --- | --- |
| **`Status`** | **No** | Mostrar **efecto exacto** (ej. `¡Def. Esp. subió mucho!`, `¡Se durmió!`, `¡Recuperó HP!`), **NUNCA** `0 daño` ni `SIN EFECTO` | Aura/destello propio (`self`) o partículas suaves (`enemy`/`field`). **Sin** `hitstop`, **sin** `shake`, **sin** `knockback`, **sin** `#dsSpeedlines` | Perfil `status` o SFX específico del estado (`heal`, `buff`, `debuff`) |
| **`Physical` / `Special` (normal)** | Sí | `-{dmg}` + multiplicador de tabla de tipos | Proyectil/contacto + hit-flash + `shake` escalado por efectividad + `hpLag` | MP3 real o sintetizador del tipo + `playHit(mult)` |
| **Daño fijo / especial** (`Sonic Boom`, `Dragon Rage`, `Night Shade`, `Seismic Toss`, `Psywave`, `Super Fang`) | Sí (fórmula propia) | `-{fixedDmg}` (ignora tabla de tipos salvo inmunidades `Ghost`/`Normal`) | Animación de impacto estándar sin crits falsos | MP3/synth del tipo + `hit_neutral` |
| **OHKO** (`Guillotine`, `Horn Drill`, `Fissure`) | Sí (100% HP si acierta) | `¡GOLPE FULMINANTE!` o `¡Falló!` | `hitstop` pesado + `#dsSpeedlines` si acierta | Finisher + `ko_faint` |

## 3. Guía Específica de Movimientos de `Status` (Estado — 55 movimientos)

Todos estos movimientos **NO deben ejecutar daño ni animación de golpe enemigo**. Usa `target` y `anim_tag` para dirigir el VFX correcto:

| # | Movimiento | Tipo | Objetivo | Prec. | PP | `anim_tag` recomendado | Efecto / Mensaje en UI (reemplaza `0 daño`) |
| ---: | --- | --- | --- | :---: | :---: | --- | --- |
| 1 | **Acid Armor** | Poison | `self` | — | 20 | `buff_def` | Sube mucho (+2) la Defensa del usuario. |
| 2 | **Agility** | Psychic | `self` | — | 30 | `buff_spd` | Sube mucho (+2) la Velocidad del usuario. |
| 3 | **Amnesia** | Psychic | `self` | — | 20 | `buff_spd` | Sube mucho (+2) la Def. Esp. (Esp. en Gen 1) del usuario. |
| 4 | **Barrier** | Psychic | `self` | — | 20 | `shield` | Sube mucho (+2) la Defensa del usuario. |
| 5 | **Confuse Ray** | Ghost | `enemy` | 100 | 10 | `status_conf` | Confunde (CONF) al rival. |
| 6 | **Conversion** | Normal | `self` | — | 30 | `transform` | Cambia el tipo del usuario al de su primer movimiento. |
| 7 | **Defense Curl** | Normal | `self` | — | 40 | `buff_def` | Sube (+1) la Defensa del usuario. |
| 8 | **Disable** | Normal | `enemy` | 100 | 20 | `debuff` | Impide al rival usar su último ataque por varios turnos. |
| 9 | **Double Team** | Normal | `self` | — | 15 | `buff_eva` | Sube (+1) la Evasión del usuario. |
| 10 | **Flash** | Normal | `enemy` | 100 | 20 | `debuff_acc` | Baja (-1) la Precisión del rival. |
| 11 | **Focus Energy** | Normal | `self` | — | 30 | `buff_crit` | Aumenta la probabilidad de golpe crítico del usuario. |
| 12 | **Glare** | Normal | `enemy` | 100 | 30 | `status_par` | Paraliza (PAR) al rival. |
| 13 | **Growl** | Normal | `enemy` | 100 | 40 | `debuff_atk` | Baja (-1) el Ataque del rival. |
| 14 | **Growth** | Normal | `self` | — | 20 | `buff_atk` | Sube (+1) el Ataque y At. Esp. del usuario. |
| 15 | **Harden** | Normal | `self` | — | 30 | `buff_def` | Sube (+1) la Defensa del usuario. |
| 16 | **Haze** | Ice | `field` | — | 30 | `field_reset` | Reinicia todos los cambios de estadísticas en combate. |
| 17 | **Hypnosis** | Psychic | `enemy` | 60 | 20 | `status_slp` | Duerme (SLP) al rival. |
| 18 | **Kinesis** | Psychic | `enemy` | 80 | 15 | `debuff_acc` | Baja (-1) la Precisión del rival. |
| 19 | **Leech Seed** | Grass | `enemy` | 90 | 10 | `status_seed` | Drena HP del rival cada turno y cura al usuario. |
| 20 | **Leer** | Normal | `enemy` | 100 | 30 | `debuff_def` | Baja (-1) la Defensa del rival. |
| 21 | **Light Screen** | Psychic | `field` | — | 30 | `screen` | Reduce a la mitad el daño Especial recibido por 5 turnos. |
| 22 | **Lovely Kiss** | Normal | `enemy` | 75 | 10 | `status_slp` | Duerme (SLP) al rival. |
| 23 | **Meditate** | Psychic | `self` | — | 40 | `buff_atk` | Sube (+1) el Ataque del usuario. |
| 24 | **Metronome** | Normal | `self` | — | 10 | `random` | Ejecuta al azar casi cualquier movimiento del juego. |
| 25 | **Mimic** | Normal | `self` | — | 10 | `copy` | Copia el último movimiento usado por el rival. |
| 26 | **Minimize** | Normal | `self` | — | 10 | `buff_eva` | Sube mucho (+2) la Evasión del usuario. |
| 27 | **Mirror Move** | Flying | `enemy` | — | 20 | `copy` | Ejecuta el último movimiento usado por el rival. |
| 28 | **Mist** | Ice | `field` | — | 30 | `screen` | Protege las estadísticas del usuario contra reducciones. |
| 29 | **Poison Gas** | Poison | `enemy` | 90 | 40 | `status_psn` | Envenena (PSN) al rival. |
| 30 | **Poison Powder** | Poison | `enemy` | 75 | 35 | `status_psn` | Envenena (PSN) al rival. |
| 31 | **Recover** | Normal | `self` | — | 5 | `heal` | Restaura el 50% del HP máximo del usuario. |
| 32 | **Reflect** | Psychic | `field` | — | 20 | `screen` | Reduce a la mitad el daño Físico recibido por 5 turnos. |
| 33 | **Rest** | Psychic | `self` | — | 5 | `heal_sleep` | Cura el 100% del HP y limpia estado, pero duerme 2 turnos. |
| 34 | **Roar** | Normal | `enemy` | — | 20 | `force_switch` | Obliga al rival a cambiar; en salvajes termina el combate. |
| 35 | **Sand Attack** | Ground | `enemy` | 100 | 15 | `debuff_acc` | Baja (-1) la Precisión del rival. |
| 36 | **Screech** | Normal | `enemy` | 85 | 40 | `debuff_def` | Baja mucho (-2) la Defensa del rival. |
| 37 | **Sharpen** | Normal | `self` | — | 30 | `buff_atk` | Sube (+1) el Ataque del usuario. |
| 38 | **Sing** | Normal | `enemy` | 55 | 15 | `status_slp` | Duerme (SLP) al rival. |
| 39 | **Sleep Powder** | Grass | `enemy` | 75 | 15 | `status_slp` | Duerme (SLP) al rival. |
| 40 | **Smokescreen** | Normal | `enemy` | 100 | 20 | `debuff_acc` | Baja (-1) la Precisión del rival. |
| 41 | **Soft-Boiled** | Normal | `self` | — | 5 | `heal` | Restaura el 50% del HP máximo del usuario. |
| 42 | **Splash** | Normal | `self` | — | 40 | `hop_noop` | No hace absolutamente nada (solo animación cómica de salto). |
| 43 | **Spore** | Grass | `enemy` | 100 | 15 | `status_slp` | Duerme (SLP) al rival con 100% de precisión. |
| 44 | **String Shot** | Bug | `enemy` | 95 | 40 | `debuff_spd` | Baja mucho (-2) la Velocidad del rival. |
| 45 | **Stun Spore** | Grass | `enemy` | 75 | 30 | `status_par` | Paraliza (PAR) al rival. |
| 46 | **Substitute** | Normal | `self` | — | 10 | `substitute` | Sacrifica HP para crear un señuelo que absorbe golpes. |
| 47 | **Supersonic** | Normal | `enemy` | 55 | 20 | `status_conf` | Confunde (CONF) al rival. |
| 48 | **Swords Dance** | Normal | `self` | — | 20 | `buff_atk` | Sube mucho (+2) el Ataque del usuario. |
| 49 | **Tail Whip** | Normal | `enemy` | 100 | 30 | `debuff_def` | Baja (-1) la Defensa del rival. |
| 50 | **Teleport** | Psychic | `self` | — | 20 | `escape` | Huye de combates salvajes (o lleva al último Centro Pokémon). |
| 51 | **Thunder Wave** | Electric | `enemy` | 90 | 20 | `status_par` | Paraliza (PAR) al rival. |
| 52 | **Toxic** | Poison | `enemy` | 90 | 10 | `status_tox` | Envenena gravemente (TOX) al rival (daño creciente por turno). |
| 53 | **Transform** | Normal | `self` | — | 10 | `transform` | Copia la forma, stats (excepto HP) y ataques del rival. |
| 54 | **Whirlwind** | Normal | `enemy` | — | 20 | `force_switch` | Obliga al rival a cambiar; en salvajes termina el combate. |
| 55 | **Withdraw** | Water | `self` | — | 40 | `buff_def` | Sube (+1) la Defensa del usuario. |

## 4. Tabla Maestra Completa (Los 165 Movimientos Gen 1)

| # | Movimiento | Tipo | Categoría | Poder | Prec. | PP | `anim_tag` | Efecto y Características Extra |
| ---: | --- | --- | --- | :---: | :---: | :---: | --- | --- |
| 1 | **Absorb** | Grass | Special | 20 | 100 | 25 | `drain` | Recupera la mitad del HP infligido al rival. |
| 2 | **Acid** | Poison | Special | 40 | 100 | 30 | `projectile` | Puede bajar la Def. Esp. del rival. |
| 3 | **Acid Armor** | Poison | Status | — | — | 20 | `buff_def` | Sube mucho (+2) la Defensa del usuario. |
| 4 | **Agility** | Psychic | Status | — | — | 30 | `buff_spd` | Sube mucho (+2) la Velocidad del usuario. |
| 5 | **Amnesia** | Psychic | Status | — | — | 20 | `buff_spd` | Sube mucho (+2) la Def. Esp. (Esp. en Gen 1) del usuario. |
| 6 | **Aurora Beam** | Ice | Special | 65 | 100 | 20 | `beam` | Puede bajar el Ataque del rival. |
| 7 | **Barrage** | Normal | Physical | 15 | 85 | 20 | `multi_hit` | Golpea de 2 a 5 veces en un turno. |
| 8 | **Barrier** | Psychic | Status | — | — | 20 | `shield` | Sube mucho (+2) la Defensa del usuario. |
| 9 | **Bide** | Normal | Physical | — | — | 10 | `charge_counter` | Absorbe daño durante 2 turnos y devuelve el doble. |
| 10 | **Bind** | Normal | Physical | 15 | 85 | 20 | `trap` | Atrapa al rival e inflige daño durante 4–5 turnos. |
| 11 | **Bite** | Dark | Physical | 60 | 100 | 25 | `melee_bite` | Puede hacer retroceder (flinch) al rival. (Tipo Normal en Gen 1 original). |
| 12 | **Blizzard** | Ice | Special | 110 | 70 | 5 | `aoe_storm` | Puede congelar (FRZ) al rival. |
| 13 | **Body Slam** | Normal | Physical | 85 | 100 | 15 | `melee_heavy` | Puede paralizar (PAR) al rival. |
| 14 | **Bone Club** | Ground | Physical | 65 | 85 | 20 | `projectile` | Puede hacer retroceder (flinch) al rival. |
| 15 | **Bonemerang** | Ground | Physical | 50 | 90 | 10 | `multi_hit` | Golpea 2 veces en un mismo turno. |
| 16 | **Bubble** | Water | Special | 40 | 100 | 30 | `projectile` | Puede bajar la Velocidad del rival. |
| 17 | **Bubble Beam** | Water | Special | 65 | 100 | 20 | `beam` | Puede bajar la Velocidad del rival. |
| 18 | **Clamp** | Water | Physical | 35 | 85 | 15 | `trap` | Atrapa al rival e inflige daño durante 4–5 turnos. |
| 19 | **Comet Punch** | Normal | Physical | 18 | 85 | 15 | `multi_hit` | Golpea de 2 a 5 veces en un turno. |
| 20 | **Confuse Ray** | Ghost | Status | — | 100 | 10 | `status_conf` | Confunde (CONF) al rival. |
| 21 | **Confusion** | Psychic | Special | 50 | 100 | 25 | `wave` | Puede confundir (CONF) al rival. |
| 22 | **Constrict** | Normal | Physical | 10 | 100 | 35 | `trap` | Puede bajar la Velocidad del rival en 1 nivel. |
| 23 | **Conversion** | Normal | Status | — | — | 30 | `transform` | Cambia el tipo del usuario al de su primer movimiento. |
| 24 | **Counter** | Fighting | Physical | — | 100 | 20 | `counter` | Si recibe un ataque físico, devuelve el doble de daño. |
| 25 | **Crabhammer** | Water | Physical | 100 | 90 | 10 | `melee_heavy` | Alta probabilidad de golpe crítico. |
| 26 | **Cut** | Normal | Physical | 50 | 95 | 30 | `slash` | Ataque físico estándar sin efecto secundario. |
| 27 | **Defense Curl** | Normal | Status | — | — | 40 | `buff_def` | Sube (+1) la Defensa del usuario. |
| 28 | **Dig** | Ground | Physical | 80 | 100 | 10 | `two_turn` | Turno 1: excava bajo tierra. Turno 2: ataca. |
| 29 | **Disable** | Normal | Status | — | 100 | 20 | `debuff` | Impide al rival usar su último ataque por varios turnos. |
| 30 | **Dizzy Punch** | Normal | Physical | 70 | 100 | 10 | `melee_punch` | Puede confundir (CONF) al rival. |
| 31 | **Double Kick** | Fighting | Physical | 30 | 100 | 30 | `multi_hit` | Golpea 2 veces en un mismo turno. |
| 32 | **Double Slap** | Normal | Physical | 15 | 85 | 10 | `multi_hit` | Golpea de 2 a 5 veces en un turno. |
| 33 | **Double Team** | Normal | Status | — | — | 15 | `buff_eva` | Sube (+1) la Evasión del usuario. |
| 34 | **Double-Edge** | Normal | Physical | 120 | 100 | 15 | `recoil` | El usuario recibe daño de retroceso (recoil). |
| 35 | **Dragon Rage** | Dragon | Special | — | 100 | 10 | `fixed_dmg` | Daño fijo: siempre inflige exactamente 40 HP. |
| 36 | **Dream Eater** | Psychic | Special | 100 | 100 | 15 | `drain` | Solo afecta a rivales dormidos; recupera la mitad del daño. |
| 37 | **Drill Peck** | Flying | Physical | 80 | 100 | 20 | `melee_drill` | Ataque físico directo sin efecto secundario. |
| 38 | **Earthquake** | Ground | Physical | 100 | 100 | 10 | `aoe_quake` | Daño doble si el rival está bajo tierra usando Dig. |
| 39 | **Egg Bomb** | Normal | Physical | 100 | 75 | 10 | `projectile_bomb` | Ataque físico explosivo sin efecto secundario. |
| 40 | **Ember** | Fire | Special | 40 | 100 | 25 | `projectile` | Puede quemar (BRN) al rival. |
| 41 | **Explosion** | Normal | Physical | 250 | 100 | 5 | `explosion` | Daño masivo; el usuario se debilita al instante. |
| 42 | **Fire Blast** | Fire | Special | 110 | 85 | 5 | `finisher_fire` | Puede quemar (BRN) al rival. |
| 43 | **Fire Punch** | Fire | Physical | 75 | 100 | 15 | `melee_punch` | Puede quemar (BRN) al rival. |
| 44 | **Fire Spin** | Fire | Special | 35 | 85 | 15 | `trap` | Atrapa al rival en llamas durante 4–5 turnos. |
| 45 | **Fissure** | Ground | Physical | — | 30 | 5 | `ohko` | OHKO: debilita de un golpe si acierta. |
| 46 | **Flamethrower** | Fire | Special | 90 | 100 | 15 | `beam` | Puede quemar (BRN) al rival. |
| 47 | **Flash** | Normal | Status | — | 100 | 20 | `debuff_acc` | Baja (-1) la Precisión del rival. |
| 48 | **Fly** | Flying | Physical | 90 | 95 | 15 | `two_turn` | Turno 1: vuela alto. Turno 2: ataca en picada. |
| 49 | **Focus Energy** | Normal | Status | — | — | 30 | `buff_crit` | Aumenta la probabilidad de golpe crítico del usuario. |
| 50 | **Fury Attack** | Normal | Physical | 15 | 85 | 20 | `multi_hit` | Golpea de 2 a 5 veces en un turno. |
| 51 | **Fury Swipes** | Normal | Physical | 18 | 80 | 15 | `multi_hit` | Golpea de 2 a 5 veces en un turno. |
| 52 | **Glare** | Normal | Status | — | 100 | 30 | `status_par` | Paraliza (PAR) al rival. |
| 53 | **Growl** | Normal | Status | — | 100 | 40 | `debuff_atk` | Baja (-1) el Ataque del rival. |
| 54 | **Growth** | Normal | Status | — | — | 20 | `buff_atk` | Sube (+1) el Ataque y At. Esp. del usuario. |
| 55 | **Guillotine** | Normal | Physical | — | 30 | 5 | `ohko` | OHKO: debilita de un golpe si acierta. |
| 56 | **Gust** | Flying | Special | 40 | 100 | 35 | `wind` | Daño doble contra Pokémon usando Fly/Bounce/Sky Drop. |
| 57 | **Harden** | Normal | Status | — | — | 30 | `buff_def` | Sube (+1) la Defensa del usuario. |
| 58 | **Haze** | Ice | Status | — | — | 30 | `field_reset` | Reinicia todos los cambios de estadísticas en combate. |
| 59 | **Headbutt** | Normal | Physical | 70 | 100 | 15 | `melee_heavy` | Puede hacer retroceder (flinch) al rival. |
| 60 | **High Jump Kick** | Fighting | Physical | 130 | 90 | 10 | `melee_kick` | Si falla, el usuario pierde la mitad de su HP. |
| 61 | **Horn Attack** | Normal | Physical | 65 | 100 | 25 | `melee` | Ataque físico estándar sin efecto secundario. |
| 62 | **Horn Drill** | Normal | Physical | — | 30 | 5 | `ohko` | OHKO: debilita de un golpe si acierta. |
| 63 | **Hydro Pump** | Water | Special | 110 | 80 | 5 | `beam` | Potente chorro de agua sin efecto secundario. |
| 64 | **Hyper Beam** | Normal | Special | 150 | 90 | 5 | `finisher_beam` | Requiere descansar (recargar) el siguiente turno. |
| 65 | **Hyper Fang** | Normal | Physical | 80 | 90 | 15 | `melee_bite` | Puede hacer retroceder (flinch) al rival. |
| 66 | **Hypnosis** | Psychic | Status | — | 60 | 20 | `status_slp` | Duerme (SLP) al rival. |
| 67 | **Ice Beam** | Ice | Special | 90 | 100 | 10 | `beam` | Puede congelar (FRZ) al rival. |
| 68 | **Ice Punch** | Ice | Physical | 75 | 100 | 15 | `melee_punch` | Puede congelar (FRZ) al rival. |
| 69 | **Jump Kick** | Fighting | Physical | 100 | 95 | 10 | `melee_kick` | Si falla, el usuario pierde la mitad de su HP. |
| 70 | **Karate Chop** | Fighting | Physical | 50 | 100 | 25 | `slash` | Alta probabilidad de golpe crítico. |
| 71 | **Kinesis** | Psychic | Status | — | 80 | 15 | `debuff_acc` | Baja (-1) la Precisión del rival. |
| 72 | **Leech Life** | Bug | Physical | 80 | 100 | 10 | `drain` | Recupera la mitad del HP infligido al rival. |
| 73 | **Leech Seed** | Grass | Status | — | 90 | 10 | `status_seed` | Drena HP del rival cada turno y cura al usuario. |
| 74 | **Leer** | Normal | Status | — | 100 | 30 | `debuff_def` | Baja (-1) la Defensa del rival. |
| 75 | **Lick** | Ghost | Physical | 30 | 100 | 30 | `melee` | Puede paralizar (PAR) al rival. |
| 76 | **Light Screen** | Psychic | Status | — | — | 30 | `screen` | Reduce a la mitad el daño Especial recibido por 5 turnos. |
| 77 | **Lovely Kiss** | Normal | Status | — | 75 | 10 | `status_slp` | Duerme (SLP) al rival. |
| 78 | **Low Kick** | Fighting | Physical | — | 100 | 20 | `melee_kick` | El daño depende del peso del rival (más pesado = más fuerte). |
| 79 | **Meditate** | Psychic | Status | — | — | 40 | `buff_atk` | Sube (+1) el Ataque del usuario. |
| 80 | **Mega Drain** | Grass | Special | 40 | 100 | 15 | `drain` | Recupera la mitad del HP infligido al rival. |
| 81 | **Mega Kick** | Normal | Physical | 120 | 75 | 5 | `melee_kick` | Patada de alto poder sin efecto secundario. |
| 82 | **Mega Punch** | Normal | Physical | 80 | 85 | 20 | `melee_punch` | Puñetazo potente sin efecto secundario. |
| 83 | **Metronome** | Normal | Status | — | — | 10 | `random` | Ejecuta al azar casi cualquier movimiento del juego. |
| 84 | **Mimic** | Normal | Status | — | — | 10 | `copy` | Copia el último movimiento usado por el rival. |
| 85 | **Minimize** | Normal | Status | — | — | 10 | `buff_eva` | Sube mucho (+2) la Evasión del usuario. |
| 86 | **Mirror Move** | Flying | Status | — | — | 20 | `copy` | Ejecuta el último movimiento usado por el rival. |
| 87 | **Mist** | Ice | Status | — | — | 30 | `screen` | Protege las estadísticas del usuario contra reducciones. |
| 88 | **Night Shade** | Ghost | Special | — | 100 | 15 | `fixed_dmg` | Daño fijo igual al nivel del usuario. |
| 89 | **Pay Day** | Normal | Physical | 40 | 100 | 20 | `projectile` | Otorga dinero extra tras terminar el combate. |
| 90 | **Peck** | Flying | Physical | 35 | 100 | 35 | `melee` | Ataque físico básico sin efecto secundario. |
| 91 | **Petal Dance** | Grass | Special | 120 | 100 | 10 | `rampage` | Ataca durante 2–3 turnos y luego confunde al usuario. |
| 92 | **Pin Missile** | Bug | Physical | 25 | 95 | 20 | `multi_hit` | Golpea de 2 a 5 veces en un turno. |
| 93 | **Poison Gas** | Poison | Status | — | 90 | 40 | `status_psn` | Envenena (PSN) al rival. |
| 94 | **Poison Powder** | Poison | Status | — | 75 | 35 | `status_psn` | Envenena (PSN) al rival. |
| 95 | **Poison Sting** | Poison | Physical | 15 | 100 | 35 | `projectile` | Puede envenenar (PSN) al rival. |
| 96 | **Pound** | Normal | Physical | 40 | 100 | 35 | `melee` | Ataque físico básico sin efecto secundario. |
| 97 | **Psybeam** | Psychic | Special | 65 | 100 | 20 | `beam` | Puede confundir (CONF) al rival. |
| 98 | **Psychic** | Psychic | Special | 90 | 100 | 10 | `wave` | Puede bajar la Def. Esp. del rival. |
| 99 | **Psywave** | Psychic | Special | — | 100 | 15 | `fixed_dmg` | Daño variable entre 50% y 150% del nivel del usuario. |
| 100 | **Quick Attack** | Normal | Physical | 40 | 100 | 30 | `dash` | Prioridad +1: el usuario ataca primero. |
| 101 | **Rage** | Normal | Physical | 20 | 100 | 20 | `melee` | Sube el Ataque del usuario cuando recibe un golpe. |
| 102 | **Razor Leaf** | Grass | Physical | 55 | 95 | 25 | `projectile` | Alta probabilidad de golpe crítico. |
| 103 | **Razor Wind** | Normal | Special | 80 | 100 | 10 | `two_turn` | Turno 1: carga. Turno 2: ataca con alto índice de crítico. |
| 104 | **Recover** | Normal | Status | — | — | 5 | `heal` | Restaura el 50% del HP máximo del usuario. |
| 105 | **Reflect** | Psychic | Status | — | — | 20 | `screen` | Reduce a la mitad el daño Físico recibido por 5 turnos. |
| 106 | **Rest** | Psychic | Status | — | — | 5 | `heal_sleep` | Cura el 100% del HP y limpia estado, pero duerme 2 turnos. |
| 107 | **Roar** | Normal | Status | — | — | 20 | `force_switch` | Obliga al rival a cambiar; en salvajes termina el combate. |
| 108 | **Rock Slide** | Rock | Physical | 75 | 90 | 10 | `aoe_rock` | Puede hacer retroceder (flinch) al rival. |
| 109 | **Rock Throw** | Rock | Physical | 50 | 90 | 15 | `projectile` | Lanza rocas sin efecto secundario. |
| 110 | **Rolling Kick** | Fighting | Physical | 60 | 85 | 15 | `melee_kick` | Puede hacer retroceder (flinch) al rival. |
| 111 | **Sand Attack** | Ground | Status | — | 100 | 15 | `debuff_acc` | Baja (-1) la Precisión del rival. |
| 112 | **Scratch** | Normal | Physical | 40 | 100 | 35 | `slash` | Arañazo básico sin efecto secundario. |
| 113 | **Screech** | Normal | Status | — | 85 | 40 | `debuff_def` | Baja mucho (-2) la Defensa del rival. |
| 114 | **Seismic Toss** | Fighting | Physical | — | 100 | 20 | `fixed_dmg` | Daño fijo igual al nivel del usuario. |
| 115 | **Self-Destruct** | Normal | Physical | 200 | 100 | 5 | `explosion` | Gran daño; el usuario se debilita al instante. |
| 116 | **Sharpen** | Normal | Status | — | — | 30 | `buff_atk` | Sube (+1) el Ataque del usuario. |
| 117 | **Sing** | Normal | Status | — | 55 | 15 | `status_slp` | Duerme (SLP) al rival. |
| 118 | **Skull Bash** | Normal | Physical | 130 | 100 | 10 | `two_turn` | Turno 1: sube Defensa. Turno 2: ataca. |
| 119 | **Sky Attack** | Flying | Physical | 140 | 90 | 5 | `two_turn` | Turno 1: carga. Turno 2: ataca (puede flinch, alto crítico). |
| 120 | **Slam** | Normal | Physical | 80 | 75 | 20 | `melee_heavy` | Golpe físico directo sin efecto secundario. |
| 121 | **Slash** | Normal | Physical | 70 | 100 | 20 | `slash` | Alta probabilidad de golpe crítico. |
| 122 | **Sleep Powder** | Grass | Status | — | 75 | 15 | `status_slp` | Duerme (SLP) al rival. |
| 123 | **Sludge** | Poison | Special | 65 | 100 | 20 | `projectile` | Puede envenenar (PSN) al rival. |
| 124 | **Smog** | Poison | Special | 30 | 70 | 20 | `gas` | Puede envenenar (PSN) al rival. |
| 125 | **Smokescreen** | Normal | Status | — | 100 | 20 | `debuff_acc` | Baja (-1) la Precisión del rival. |
| 126 | **Soft-Boiled** | Normal | Status | — | — | 5 | `heal` | Restaura el 50% del HP máximo del usuario. |
| 127 | **Solar Beam** | Grass | Special | 120 | 100 | 10 | `two_turn_beam` | Turno 1: carga luz solar. Turno 2: dispara haz. |
| 128 | **Sonic Boom** | Normal | Special | — | 90 | 20 | `fixed_dmg` | Daño fijo: siempre inflige exactamente 20 HP. |
| 129 | **Spike Cannon** | Normal | Physical | 20 | 100 | 15 | `multi_hit` | Golpea de 2 a 5 veces en un turno. |
| 130 | **Splash** | Normal | Status | — | — | 40 | `hop_noop` | No hace absolutamente nada (solo animación cómica de salto). |
| 131 | **Spore** | Grass | Status | — | 100 | 15 | `status_slp` | Duerme (SLP) al rival con 100% de precisión. |
| 132 | **Stomp** | Normal | Physical | 65 | 100 | 20 | `melee_heavy` | Puede hacer retroceder (flinch) al rival. |
| 133 | **Strength** | Normal | Physical | 80 | 100 | 15 | `melee_heavy` | Ataque físico sólido sin efecto secundario. |
| 134 | **String Shot** | Bug | Status | — | 95 | 40 | `debuff_spd` | Baja mucho (-2) la Velocidad del rival. |
| 135 | **Struggle** | Normal | Physical | 50 | — | — | `recoil` | Solo usable sin PP; daña también al usuario. |
| 136 | **Stun Spore** | Grass | Status | — | 75 | 30 | `status_par` | Paraliza (PAR) al rival. |
| 137 | **Submission** | Fighting | Physical | 80 | 80 | 20 | `recoil` | El usuario recibe daño de retroceso (recoil). |
| 138 | **Substitute** | Normal | Status | — | — | 10 | `substitute` | Sacrifica HP para crear un señuelo que absorbe golpes. |
| 139 | **Super Fang** | Normal | Physical | — | 90 | 10 | `fixed_dmg` | Siempre reduce a la mitad el HP actual del rival. |
| 140 | **Supersonic** | Normal | Status | — | 55 | 20 | `status_conf` | Confunde (CONF) al rival. |
| 141 | **Surf** | Water | Special | 90 | 100 | 15 | `aoe_wave` | Ola de agua que golpea a todos los adyacentes. |
| 142 | **Swift** | Normal | Special | 60 | ∞ | 20 | `projectile` | Nunca falla; ignora cambios de Precisión y Evasión. |
| 143 | **Swords Dance** | Normal | Status | — | — | 20 | `buff_atk` | Sube mucho (+2) el Ataque del usuario. |
| 144 | **Tackle** | Normal | Physical | 40 | 100 | 35 | `dash` | Placaje físico estándar sin efecto secundario. |
| 145 | **Tail Whip** | Normal | Status | — | 100 | 30 | `debuff_def` | Baja (-1) la Defensa del rival. |
| 146 | **Take Down** | Normal | Physical | 90 | 85 | 20 | `recoil` | El usuario recibe daño de retroceso (recoil). |
| 147 | **Teleport** | Psychic | Status | — | — | 20 | `escape` | Huye de combates salvajes (o lleva al último Centro Pokémon). |
| 148 | **Thrash** | Normal | Physical | 120 | 100 | 10 | `rampage` | Ataca durante 2–3 turnos y luego confunde al usuario. |
| 149 | **Thunder** | Electric | Special | 110 | 70 | 10 | `bolt` | Puede paralizar (PAR) al rival. |
| 150 | **Thunder Punch** | Electric | Physical | 75 | 100 | 15 | `melee_punch` | Puede paralizar (PAR) al rival. |
| 151 | **Thunder Shock** | Electric | Special | 40 | 100 | 30 | `bolt` | Puede paralizar (PAR) al rival. |
| 152 | **Thunder Wave** | Electric | Status | — | 90 | 20 | `status_par` | Paraliza (PAR) al rival. |
| 153 | **Thunderbolt** | Electric | Special | 90 | 100 | 15 | `bolt` | Puede paralizar (PAR) al rival. |
| 154 | **Toxic** | Poison | Status | — | 90 | 10 | `status_tox` | Envenena gravemente (TOX) al rival (daño creciente por turno). |
| 155 | **Transform** | Normal | Status | — | — | 10 | `transform` | Copia la forma, stats (excepto HP) y ataques del rival. |
| 156 | **Tri Attack** | Normal | Special | 80 | 100 | 10 | `beam` | Puede paralizar, quemar o congelar al rival. |
| 157 | **Twineedle** | Bug | Physical | 25 | 100 | 20 | `multi_hit` | Golpea 2 veces en un turno y puede envenenar (PSN). |
| 158 | **Vine Whip** | Grass | Physical | 45 | 100 | 25 | `slash` | Ataque de lianas físico sin efecto secundario. |
| 159 | **Vise Grip** | Normal | Physical | 55 | 100 | 30 | `melee` | Ataque físico estándar sin efecto secundario. |
| 160 | **Water Gun** | Water | Special | 40 | 100 | 25 | `projectile` | Chorro de agua básico sin efecto secundario. |
| 161 | **Waterfall** | Water | Physical | 80 | 100 | 15 | `dash` | Puede hacer retroceder (flinch) al rival. |
| 162 | **Whirlwind** | Normal | Status | — | — | 20 | `force_switch` | Obliga al rival a cambiar; en salvajes termina el combate. |
| 163 | **Wing Attack** | Flying | Physical | 60 | 100 | 35 | `slash` | Ataque físico con alas sin efecto secundario. |
| 164 | **Withdraw** | Water | Status | — | — | 40 | `buff_def` | Sube (+1) la Defensa del usuario. |
| 165 | **Wrap** | Normal | Physical | 15 | 90 | 20 | `trap` | Atrapa al rival e inflige daño durante 4–5 turnos. |

## 5. Esquema JSON Recomendado para Integrar en Código (`engine/`)

```json
{
  "Amnesia": {
    "type": "Psychic",
    "category": "status",
    "power": null,
    "acc": null,
    "pp": 20,
    "target": "self",
    "animTag": "buff_spd",
    "statChange": {
      "spDef": 2
    },
    "showZeroDamage": false
  },
  "Rest": {
    "type": "Psychic",
    "category": "status",
    "power": null,
    "acc": null,
    "pp": 5,
    "target": "self",
    "animTag": "heal_sleep",
    "healPct": 1.0,
    "selfStatus": "SLP",
    "selfStatusTurns": 2,
    "showZeroDamage": false
  },
  "Headbutt": {
    "type": "Normal",
    "category": "physical",
    "power": 70,
    "acc": 100,
    "pp": 15,
    "target": "enemy",
    "animTag": "melee_heavy",
    "secondary": {
      "flinchChance": 0.3
    },
    "showZeroDamage": false
  },
  "Dragon Rage": {
    "type": "Dragon",
    "category": "special",
    "power": null,
    "fixedDamage": 40,
    "acc": 100,
    "pp": 10,
    "target": "enemy",
    "animTag": "fixed_dmg",
    "showZeroDamage": false
  }
}
```
