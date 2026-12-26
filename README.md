# graphic-coding-js

Un GIF de pixel art acogedor —*Cozy Coding Room*— que refleja tu actividad real de GitHub del día. Una habitación 3:2 con escritorio, portátil, teclado y ratón morados, lámpara, luces de hadas, pósters, peluches y una foto enmarcada de tres perros; la escena cambia de estado según cuánto hayas contribuido hoy y se reproduce en bucle perfecto para incrustarla en tu README de perfil.

![Los cuatro estados de la habitación](docs/preview-states.png)

> La imagen superior es una hoja de contacto de los 4 estados (0 reposo, 1 casual, 2 focus, 3 deep). El GIF de producción está en [`output/coding-room.gif`](output/coding-room.gif) y es el que debes incrustar en tu perfil.

## Tabla de contenidos

- [Qué hace](#qué-hace)
- [Tecnologías](#tecnologías)
- [Cómo está hecho](#cómo-está-hecho)
- [Los cuatro estados](#los-cuatro-estados)
- [Cómo se calcula el estado](#cómo-se-calcula-el-estado)
- [Requisitos](#requisitos)
- [Instalación y configuración](#instalación-y-configuración)
- [Uso](#uso)
- [Variables de entorno](#variables-de-entorno)
- [Automatización con GitHub Actions](#automatización-con-github-actions)
- [Presupuesto de tamaño y escala](#presupuesto-de-tamaño-y-escala)
- [Solución de problemas](#solución-de-problemas)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Pruebas](#pruebas)
- [Notas de diseño](#notas-de-diseño)

## Qué hace

- Consulta tu actividad de GitHub **del día local** (en tu `TIMEZONE`, por defecto `America/Guayaquil`) y de los 6 días anteriores mediante una única petición GraphQL con alias.
- Clasifica el día en uno de cuatro estados y dibuja la habitación con ese ambiente (atardecer, anochecer o noche cerrada), iluminación, pantalla del portátil, lámpara, teclado y ratón, y la animación del personaje.
- Exporta un GIF89a en **bucle infinito**, a **360×240 internos** escalado ×3 con vecino más cercano a **1080×720**, **60 fotogramas a 10 fps** (6 s por vuelta). El cierre del bucle es continuo: todas las animaciones son periódicas respecto al número de fotogramas.
- Escribe el GIF de forma atómica (archivo temporal + `rename`): si algo falla, el último GIF válido se conserva intacto.
- Respeta un presupuesto de tamaño (`MAX_GIF_BYTES`, 3 MB por defecto) y, si se supera, reintenta con escala ×2 y luego ×1.

## Tecnologías

| Área | Tecnología | Uso en el proyecto |
| --- | --- | --- |
| Runtime | **Node.js ≥ 20** (ESM) | Ejecuta la CLI y los scripts de generación, simulación y vistas previas |
| Datos | **GitHub GraphQL API** | Una sola consulta con un alias por día local para obtener los contadores de los últimos 7 días |
| Dibujo | **`@napi-rs/canvas`** | Compone la escena por capas a partir de los PNG de `assets/` y exporta las vistas previas PNG |
| Codificación GIF | **`gifenc`** | Paleta global de hasta 255 colores, fotogramas delta con transparencia y salida GIF89a |
| Fechas | **`Intl.DateTimeFormat`** | Resuelve la zona horaria IANA (`TIMEZONE`) y los rangos de cada día local |
| Configuración | **`dotenv`** | Carga las variables desde `.env` |
| Pruebas | **`node:test` + `omggif`** | 48 pruebas sin red ni credenciales; `omggif` decodifica el GIF para validar bucle, retardo y fotogramas |
| Automatización | **GitHub Actions** | Cron cada 2 h, ejecución manual y commit automático del GIF actualizado |

Sin frameworks de servidor ni dependencias nativas pesadas más allá de `@napi-rs/canvas`: todo se ejecuta como scripts de Node desde la línea de comandos.

## Cómo está hecho

El flujo de `npm run generate` (y del job de Actions) es una tubería de cinco etapas:

1. **Configuración** (`src/config.js`): valida `TIMEZONE`, parsea y acota los valores numéricos (`GIF_SCALE`, `GIF_FPS`, `GIF_FRAMES`, `MAX_GIF_BYTES`), lee `ACTIVITY_THRESHOLDS` y exige `GITHUB_TOKEN` + `GITHUB_USERNAME` en producción.
2. **Datos** (`src/github/`): `timezone.js` calcula los 7 días locales (hoy + 6 anteriores) en la zona configurada; `client.js` lanza una única petición GraphQL con reintentos y mensajes de error claros (401, 403, rate limit, usuario inexistente, red).
3. **Puntuación y estado** (`src/activity/`): `metrics.js` normaliza los contadores con pesos sin contar dos veces la misma contribución; `score.js` aplica `0.85 × hoy + 0.15 × media de los 6 días previos`; `classify.js` convierte la puntuación en estado `0–3` según `T1,T2`.
4. **Render** (`src/scene/`): `renderer.js` dibuja cada fotograma en un búfer interno de 360×240; `layers/` añade luz, lámpara, portátil, ventana, silla, personaje y animaciones (parpadeo, giro de cabeza, tecleo, scroll del código) con `sprites/` y la ilustración de `assets/`; `png.js` exporta vistas previas escaladas por vecino más cercano.
5. **GIF y escritura** (`src/gif/` + `src/cli/generate.js`): `quantize.js` construye una paleta global de 255 colores, `encode.js` codifica en GIF89a con delta frames y valida cabecera, dimensiones, fotogramas, retardo, bucle infinito y trailer; si supera `MAX_GIF_BYTES` reintenta a menor escala; por último escribe a un `.tmp` y renombra de forma atómica, de modo que un fallo nunca corrompe el GIF anterior.

Para ver el resultado sin tocar el GIF de producción están `npm run simulate` (datos simulados o contadores propios) y `npm run preview` (PNG, GIF por estado o hoja de contacto).

## Los cuatro estados

| Estado | Nombre | Condición (puntuación) | Ambiente | Pantalla del portátil | Personaje |
| --- | --- | --- | --- | --- | --- |
| 0 | **Resting** (reposo) | 0 contribuciones hoy (o puntuación 0) | Atardecer, lámpara apagada | Apagada | Sin teclear; respira, parpadea y gira la cabeza |
| 1 | **Casual Coding** | `0 < score < T1` | Atardecer, lámpara apagada | Editor tenue, scroll lento (0,5 px/fotograma) | Teclea con la mano izquierda |
| 2 | **Focus Mode** | `T1 ≤ score < T2` | Anochecer, lámpara encendida | Código con barra lateral, scroll medio (1,0 px/fotograma) | Teclea con ambas manos y usa el ratón |
| 3 | **Deep Coding** | `score ≥ T2` | Noche cerrada, lámpara encendida | Código a pantalla completa, terminal y minimapa, scroll rápido (1,5 px/fotograma) | Teclea con ambas manos y usa el ratón |

Con los umbrales por defecto `ACTIVITY_THRESHOLDS=2,8`: `T1 = 2` y `T2 = 8`.

Piezas fijas de la escena: póster de *First Impressions of Earth* (The Strokes) con bandas rojas, naranjas y crema; peluches de Snoopy, Psyduck y Piplup; foto enmarcada de tres perros con pétalos de flores; lámpara de escritorio; luces de hadas; planta; libros y cuadernos; taza de café; silla capitoné verde salvia; ventana con ciudad lejana; y **teclado externo y ratón morados** junto al portátil sobre una base elevadora.

## Cómo se calcula el estado

Para cada uno de los 7 días locales (de más antiguo a hoy) se obtienen los contadores de GitHub:

- `contributionCalendar.totalContributions` → total de contribuciones únicas del día.
- `totalCommitContributions`, `totalPullRequestContributions`, `totalIssueContributions`, `totalPullRequestReviewContributions`, `restrictedContributionsCount`.

Cada día se normaliza con pesos:

| Tipo | Peso |
| --- | --- |
| commits | 1,0 |
| issues | 1,5 |
| pull requests | 2,0 |
| reviews | 2,0 |
| contribuciones restringidas | 1,0 |
| genéricas (total sin desglose) | 1,0 |

Si la suma de los contadores por tipo supera el total único del calendario, se reescalan proporcionalmente para no contar dos veces la misma contribución; si falta desglose, la diferencia se asigna como contribución genérica de peso 1. El proceso es determinista y no inventa actividad: un día sin contribuciones vale 0.

La puntuación del día es:

```
score = 0.85 × weighted_hoy + 0.15 × media(weighted de los 6 días anteriores)
```

Si hoy no hay contribuciones, la puntuación es 0 y el estado queda bloqueado en **Resting** aunque ayer hubiera sido intenso. Después se aplican los umbrales `casual` (T1) y `focus` (T2). `FORCE_STATE` (solo para depuración, nunca en producción) permite forzar el estado visual sin alterar los datos.

Ejemplo: un día con 3 commits, 1 PR y 1 issue vale `3·1 + 1·2 + 1·1,5 = 6,5`; con la media reciente el score ronda 5,7 y cae en Focus Mode (estado 2).

## Requisitos

- **Node.js ≥ 20** (probado con Node 22).
- npm.
- Un **token personal de GitHub** con permiso de lectura de tu actividad. Para contar contribuciones en repositorios privados, el token debe ser tuyo (un *fine-grained token* o un *classic PAT* con `read:user` y acceso a esos repositorios). El `GITHUB_TOKEN` por defecto de GitHub Actions **no** sirve para leer contribuciones privadas.

## Instalación y configuración

```bash
git clone https://github.com/<tu-usuario>/graphic-coding-js.git
cd graphic-coding-js
npm install
cp .env.example .env    # en PowerShell: Copy-Item .env.example .env
```

Edita `.env` y rellena al menos:

```dotenv
GITHUB_TOKEN=ghp_tu_token_aqui
GITHUB_USERNAME=tu-usuario
TIMEZONE=America/Guayaquil
```

`.env` está en `.gitignore`; nunca subas tu token al repositorio. Para probar sin token, usa el modo simulado (`--simulate`) o `TEST_MODE=true`.

## Uso

```bash
# 1) Producción: lee tu actividad real y escribe en output/coding-room.gif
npm run generate

# 2) Simulación (sin credenciales ni red): elige el estado que quieras ver
npm run simulate -- --state 0
npm run simulate -- --state 2 --out output/preview/focus.gif

# Simulación con contadores propios (commits, prs, issues, reviews)
npm run simulate -- --commits 8 --prs 2 --issues 2 --reviews 1 --state 3

# 3) Vistas previas PNG/GIF (no tocan el GIF de producción)
npm run preview -- --state 2 --frame 26        # PNG del fotograma 26
npm run preview -- --state 2 --gif             # GIF del estado 2
npm run preview -- --state 3 --sheet           # secuencia de 6 fotogramas
npm run preview:all                            # hoja de contacto de los 4 estados
npm run preview -- --state 0 --frame 10 --scale 3 --out output/preview/lo-que-sea.png
```

Opciones de `generate` / `simulate`:

| Opción | Descripción |
| --- | --- |
| `--simulate` | Usa datos simulados en lugar de consultar GitHub |
| `--state 0\|1\|2\|3` | Estado solicitado en simulación (0–3) |
| `--commits N`, `--prs N`, `--issues N`, `--reviews N` | Contadores de hoy en simulación |
| `--out RUTA` | Ruta de salida (relativa al directorio actual o absoluta) |
| `--scale N` | Escala de salida (1–4); por defecto `GIF_SCALE` |
| `--quiet` | No imprime el resumen |
| `--help` | Muestra la ayuda |

Opciones de `preview`: `--state`, `--frame`, `--scale`, `--out`, `--gif`, `--sheet`, `--all`.

`npm run simulate` con `--state` usa presets calibrados para caer en ese estado. Si pasas contadores propios, manda el cálculo real (por ejemplo, `--state 3 --commits 0` dará estado 0).

## Variables de entorno

| Variable | Por defecto | Descripción |
| --- | --- | --- |
| `GITHUB_TOKEN` | — (obligatoria en producción) | Token personal de GitHub para GraphQL |
| `GITHUB_USERNAME` | — (obligatoria en producción) | Usuario cuyo calendario se consulta |
| `TIMEZONE` | `America/Guayaquil` | Zona horaria IANA que define el "hoy" y los 7 días consultados |
| `OUTPUT_PATH` | `./output/coding-room.gif` | Ruta del GIF (relativa a la raíz del proyecto) |
| `ACTIVITY_THRESHOLDS` | `2,8` | `T1,T2` con `0 < T1 < T2` |
| `TEST_MODE` | `false` | Si es `true`, genera con datos simulados (no uses token real) |
| `FORCE_STATE` | vacío | Fuerza el estado visual `0`–`3` en producción (solo depuración) |
| `GIF_SCALE` | `3` | Escala entera 1–4 (1080×720 con 3) |
| `GIF_FPS` | `10` | Fotogramas por segundo (2–30) |
| `GIF_FRAMES` | `60` | Número de fotogramas del bucle (4–240) |
| `MAX_GIF_BYTES` | `3145728` | Presupuesto de tamaño en bytes (3 MB) |

## Automatización con GitHub Actions

El flujo está en [`.github/workflows/update-gif.yml`](.github/workflows/update-gif.yml). Se ejecuta:

- Cada 2 horas a los `:17` UTC.
- A las `04:53` UTC (23:53 en Guayaquil), justo antes de que cambie el día local, para que el GIF ya corresponda al día correcto a medianoche.
- Manualmente desde la pestaña *Actions* (`workflow_dispatch`).

Pasos: checkout → Node 22 → `npm ci` → `npm test` → `npm run generate` → si `output/coding-room.gif` cambió, lo confirma y lo sube con `[skip ci]`. Si el paso de generación falla, el job se detiene y el GIF anterior permanece en el repositorio.

Configuración necesaria en GitHub:

1. Crea un **token personal** (fine-grained o classic con `read:user` y acceso a repos privados si quieres contarlos).
2. En el repositorio: *Settings → Secrets and variables → Actions → New repository secret* con el nombre exacto **`GH_ACTIVITY_TOKEN`** y pega tu token como valor.
3. Opcionalmente, en *Variables*, define `GITHUB_USERNAME` si el dueño del repositorio no es tu usuario de GitHub, `TIMEZONE` y `ACTIVITY_THRESHOLDS`.

El flujo tiene `permissions: contents: write` y `concurrency` para no solapar ejecuciones. El `GITHUB_TOKEN` del entorno de Actions no se usa para leer la actividad.

Para incrustarlo en tu README de perfil:

```markdown
![Cozy coding room](https://github.com/dkac14/graphic-coding-js/blob/main/output/coding-room.gif?raw=true)
```

## Presupuesto de tamaño y escala

El GIF se codifica con paleta global de hasta 255 colores y fotogramas delta (transparencia en el índice 0), lo que reduce mucho el peso. Tras codificar se valida la estructura (cabecera `GIF89a`, dimensiones, número de fotogramas, retardo por fotograma, extensión `NETSCAPE2.0` con repetición infinita, trailer único). Si el archivo supera `MAX_GIF_BYTES`, se reintenta automáticamente con escala ×2 y luego ×1; si aun así se supera, se avisa por consola y se escribe igualmente el de menor escala. Si la validación falla o la API da error, **no se escribe nada** y se conserva el GIF válido anterior.

Tamaños aproximados con la configuración por defecto (1080×720, 60 fotogramas): estado 0 ≈ 0,98 MB, estado 1 ≈ 0,96 MB, estado 2 ≈ 1,9 MB, estado 3 ≈ 2,0 MB.

## Solución de problemas

| Síntoma | Causa probable | Qué hacer |
| --- | --- | --- |
| `Faltan variables de entorno: GITHUB_TOKEN, GITHUB_USERNAME` | `.env` ausente o incompleto | Copia `.env.example` a `.env` y rellena los valores, o usa `npm run simulate` |
| `GitHub GraphQL: Could not resolve to a User with the login of '...'` o `El usuario de GitHub "..." no existe o no es accesible` | Usuario mal escrito o inexistente | Revisa `GITHUB_USERNAME` (sin `@`) |
| `GitHub respondió 401: Bad credentials` | Token caducado o mal copiado | Genera un token nuevo y actualiza `.env` o el secreto |
| `GitHub respondió 403` / error de *rate limit* con `Reintentar después de N s` | Límite de la API agotado | Espera al reinicio indicado o reduce la frecuencia del cron; el GIF anterior se conserva |
| El GIF no cambia aunque trabajaste | Las contribuciones son en repos privados y el token no tiene acceso, o el día local aún no cambió | Usa un token propio con acceso a esos repositorios; recuerda que el día se calcula en `TIMEZONE` |
| `TIMEZONE inválido` | Zona horaria que no existe en IANA | Usa un nombre como `America/Guayaquil`, `Europe/Madrid`, `America/Bogota` |
| `ACTIVITY_THRESHOLDS inválido` | Formato incorrecto o T1 ≥ T2 | Usa `"T1,T2"` con `0 < T1 < T2`, por ejemplo `2,8` |
| `Error: escrito ... .tmp` o similar | Permisos o disco | Comprueba permisos de la carpeta `output/`; el GIF anterior sigue intacto |
| En Actions no aparecen contribuciones privadas | Se está usando el token del repositorio | Crea el secreto `GH_ACTIVITY_TOKEN` con tu token personal |

## Estructura del proyecto

```
.
├── .env.example
├── .github/workflows/update-gif.yml   # cron + ejecución manual
├── docs/preview-states.png            # hoja de contacto de los 4 estados
├── output/coding-room.gif             # GIF de producción (versionado)
├── src/
│   ├── config.js                      # carga y validación de variables de entorno
│   ├── github/
│   │   ├── client.js                  # petición GraphQL con reintentos y errores claros
│   │   └── timezone.js                # días locales (hoy + 6 anteriores) en la zona configurada
│   ├── activity/
│   │   ├── metrics.js                 # normalización y pesos de contribuciones
│   │   ├── score.js                   # puntuación y metadatos de estado
│   │   └── classify.js                # umbrales → estado 0–3
│   ├── gif/
│   │   ├── quantize.js                # paleta global de 255 colores (gifenc)
│   │   └── encode.js                  # codificación, delta frames y validación del GIF
│   ├── scene/
│   │   ├── canvas.js                  # PixelBuffer con primitivas de dibujo entero
│   │   ├── palette.js / themes.js     # colores y guiones de animación por estado
│   │   ├── geometry.js, png.js        # geometría y exportación PNG/escalado
│   │   ├── renderer.js                # composición de capas y bucle continuo
│   │   ├── layers/                    # dusk.js (luces y editor), poses.js (personaje)
│   │   └── sprites/                   # peluches, perros, galería de pared
│   └── cli/
│       ├── generate.js                # producción, simulación y escritura atómica
│       └── preview.js                 # vistas previas PNG/GIF y hojas de contacto
└── tests/                             # pruebas con node:test
```

## Pruebas

```bash
npm test
```

Las pruebas cubren la zona horaria y los días locales, la normalización y puntuación de actividad, la clasificación, la configuración, el cliente de GitHub (simulado con `fetch` falso), la codificación/validación del GIF (decodificando con `omggif`), la continuidad del bucle en los cuatro estados y la CLI (salida atómica, simulación, errores). No realizan peticiones de red reales ni necesitan `.env`.

## Notas de diseño

- **Sin datos inventados:** el modo real solo pinta lo que devuelve la API. Todo lo demás (simulaciones, previews) está etiquetado como tal en la salida.
- **Bucle continuo:** cada animación (parpadeo, giro de cabeza, mechones, vapor, luces de la ventana, scroll del código y del terminal, cursor) está definida en módulo del número de fotogramas, de modo que el último fotograma enlaza con el primero.
- **Cámara fija:** plano 3/4 trasero sin movimiento de cámara; los cambios de estado son de luz, pantalla y acción del personaje.
- **Escena pixel art:** se dibuja píxel a píxel en un búfer de 360×240 y se exporta con escalado por vecino más cercano para conservar el look nítido.
- **Trazabilidad:** cada ejecución imprime la fuente de datos, los contadores de hoy, la puntuación, el estado y las características del GIF generado.

## Edición ilustrada

El GIF incluido muestra Focus Mode simulado. El flujo de GitHub Actions usa la actividad real y requiere el secreto GH_ACTIVITY_TOKEN. Sube también la carpeta assets. Para probar otro estado sin reemplazar el GIF del perfil, usa por ejemplo:

```bash
npm ci
npm run preview -- --state 3 --gif
```

El motor de Canvas reduce la ilustración de assets/focus.png a 360 × 240. Las capas de giro half.png y back.png tienen fondo transparente fuera de la región de la cabeza y el cuello. Conservan un margen de pared para tapar la silueta anterior. Si cambias la posición de la cabeza, actualiza las tres imágenes y los límites de copia en poses.js. El movimiento de regreso invierte las poses. Los siete puntos de reach controlan el trayecto de la mano derecha. La pose de reposo mantiene las manos apoyadas sin pulsaciones.

El editor muestra trazos ilustrativos, nunca código de repositorios. Los datos de GitHub solo determinan el estado visual. El antiguo motor geométrico se conserva en classic.js como referencia y queda fuera del render predeterminado.
