# filmlab

Antes llamado Cine Data Lab. Proyecto de Vercel: `filmlab` (URL: filmlab-app.vercel.app).
Repo de GitHub: `rocioelgorriaga/filmlab`.

Laboratorio web de visualización de datos de cine (MVP). Plataforma en inglés.
PRD completo: `docs/PRD-v1.1.md` + cambios de `docs/PRD-v1.2-cambios.md` (dos niveles: Paleta y Huella).

## Antes de escribir código
Leer `AGENTS.md`: esta versión de Next.js tiene cambios respecto a lo habitual;
consultar `node_modules/next/dist/docs/` antes de usar APIs de Next.

## Stack y decisiones
- Next.js (App Router) + TypeScript + Tailwind, desplegado en Vercel
- Gráficos: Recharts (scatter); la Huella es SVG propio (48 segmentos)
- Sin base de datos ni backend: los datos son un JSON estático en `/src/data`
- Sin cuentas, comentarios ni subtítulos/diálogo (fuera de alcance)
- Se publican solo datos derivados (HEX, números), nunca frames
- El estado de la vista (ejes, filtros, películas) vive en la URL
- Responsive y paleta apta para daltonismo

## Modelo de datos
- Tipos: `src/types/film.ts` (PRD 6.3 + niveles v1.2). Acceso a datos: solo vía `src/lib/data.ts`.
- `src/data/films.json` son DATOS REALES, generados por `node scripts/build-films.mjs` desde `data/tmdb`,
  `data/palettes` y `data/pilot/metrics`. No editarlo a mano. Los workflows de GitHub lo regeneran solos:
  un push que toca `data/seed/` o `scripts/fetch-tmdb.mjs` dispara "Fetch TMDB metadata" y al terminar arranca solo
  "Compute palettes from TMDB images" (cola `data-update`; cada uno hace pull antes de commitear). Claude no puede
  correrlos a mano. Coincidencias TMDB "low" (no coincide el director) se ignoran: mejor sin datos que con otra película.
- `dataLevel`: `fingerprint` (película completa), `palette` (8+ imágenes) o `insufficient` (no va al scatter,
  sí al buscador; PRD v1.2 opción A). Métricas sin datos = `null`; el scatter solo ofrece métricas con 5+ películas.
- Varios años: una lista por edición (`data/seed/competitions-<año>.csv`, `awards-<año>.csv`). Los scripts y workflows
  procesan todos los años. Hoy: 2025 y 2026.
- Premios oficiales en `data/seed/awards-<año>.csv` (orden oficial = orden del archivo). En la home solo se listan
  premios de películas con paleta.
- Idioma original (`language`) y hablados (`languages`) vienen de TMDB.
- Países: todos los coproductores, el de origen primero (`originCountryCodes` de TMDB; requiere correr "Fetch TMDB metadata").
- Atribución de TMDB obligatoria en el pie de página. "About the data" en `/about`.
- `/data-check`: página interna para validar que los datos cargan.
- Datos reales en preparación en `/data` (ver `data/README.md`): lista de competencias 2025 y metadata de TMDB
  (`scripts/fetch-tmdb.mjs`, se corre con el workflow "Fetch TMDB metadata"; secreto `TMDB_API_KEY`).
  No se usan en el sitio hasta tener las métricas visuales reales.
- Paletas (nivel 1): fotos de prensa en `data/stills/<film_id>/` (locales, nunca se commitean) →
  `etl/palette_metrics.py` (o doble clic en `Calcular paletas.command`) → `data/palettes/<film_id>.json`.
- Paletas automáticas: workflow "Compute palettes from TMDB images" (`etl/tmdb_palettes.py`) baja backdrops sin texto
  de TMDB a una carpeta temporal, calcula la paleta y borra las imágenes. Las fotos de prensa locales tienen prioridad.
- Color característico (opción B) compartido en `color_clusters()` de `etl/visual_metrics.py`.
- No usar copias no autorizadas de películas (p. ej. releases de sitios de descargas) para ningún dato.
- Piloto: `data/pilot/` (10 películas) + `etl/visual_metrics.py` (Python, ffmpeg, PySceneDetect). Corre en la
  computadora de Rocío sobre sus archivos; `videos.local.csv` (rutas locales) nunca se commitea.

## Forma de trabajo
Tareas chicas, una por vez. No agregar dependencias sin avisar.

## Visualización
- Rutas: `/` = todos los años, `/2025`, `/2026` = un año (`src/app/[year]`). Las dos usan `HomeView.tsx`;
  `YearSelect.tsx` cambia de ruta. Los insights se calculan por año (`Edition = number | null` en `insights.ts`).
- Home (scroll narrativo, tres miradas): portada + cifras clave (películas, festivales, idiomas, duración mediana),
  Highlights (mezcla de las miradas), capítulos Color (`HowToRead.tsx`, `ColorFamilies.tsx`), Length (`LengthChart.tsx`,
  un punto por película por festival) y Language (`LanguageChart.tsx`: idioma del país anfitrión / inglés / otro =
  los 3 colores), explorador, festivales (`FestivalCompare.tsx`, las tres miradas), premios, juego y todas las paletas.
  Tarjetas de hallazgos: `InsightCards.tsx` (las que tienen params configuran el scatter vía URL).
  Textos y cifras se calculan en `src/lib/insights.ts`: no escribir números a mano en los componentes.
- Festivales (hoy): Cannes, Venecia, Berlinale, San Sebastián, Locarno (competencias oficiales), TIFF (Platform, su única
  sección con jurado), Sundance (U.S. Dramatic + World Cinema Dramatic: dos grandes premios por año) y New York (Main
  Slate: no es competencia, sin premios). Una película en dos festivales es dos filas; las cifras clave la cuentan una vez.
  Locarno usa el francés como idioma anfitrión (decisión de Rocío).
- Festivales = lista abierta: salen de los datos (`festivalsOf`). `src/lib/festivals.ts` solo agrega nombre visible,
  país e idiomas anfitriones y premio mayor. Nunca escribir la lista de festivales a mano en textos.
- Duración e idioma están para todas las películas: en el scatter, si ningún eje es de color (métricas sin `visual`),
  se grafican también las películas sin paleta.
- Scatter: `src/components/Explorer.tsx`; métricas de ejes en `src/lib/metrics.ts` (clave corta = valor en la URL).
- Estado en la URL: `x`, `y`, `color`, `festival`, `country`, `lang`, `film`. Festival, país e idioma resaltan (el resto
  queda gris). Modo de color "Year" solo cuando hay más de un año.
- Buscador: `src/components/FilmSearch.tsx` (título o director; elegir = seleccionar la película en el scatter).
- Descarga PNG: `src/lib/export-png.ts` (canvas en el navegador, sin dependencias): gráfico del explorador y tarjeta
  1200x630 con la paleta de cada película. Solo dibuja datos derivados, nunca imágenes.
- Huella: `src/components/Fingerprint.tsx` (SVG propio), página `/film/[id]` generada estática para cada película.
- Colores categóricos: máximo 3 en el scatter (validados para daltonismo): `#257de0`, `#f47230`, `#00b894`.
  Por eso Festival (5 valores) es un filtro que resalta, no un color. No agregar un 4.º color.
