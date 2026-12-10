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
- Tipos: `src/types/film.ts` (PRD sección 6.3). Acceso a datos: solo vía `src/lib/data.ts`.
- `src/data/films.json` hoy es SIMULADO (títulos y métricas inventados, `isMock: true`).
  Se regenera con `node scripts/generate-mock-data.mjs`. El ETL real lo reemplazará con el mismo formato.
- Mientras `isMock` sea true, se muestra el aviso de datos simulados en todas las páginas.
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
- Scatter: `src/components/Explorer.tsx`; métricas de ejes en `src/lib/metrics.ts` (clave corta = valor en la URL).
- Estado en la URL: `x`, `y`, `color`, `festival`, `film` (película seleccionada).
- Buscador: `src/components/FilmSearch.tsx` (título o director; elegir = seleccionar la película en el scatter).
- Huella: `src/components/Fingerprint.tsx` (SVG propio), página `/film/[id]` generada estática para cada película.
- Colores categóricos: máximo 3 en el scatter (validados para daltonismo): `#257de0`, `#f47230`, `#00b894`.
  Por eso Festival (5 valores) es un filtro que resalta, no un color. No agregar un 4.º color.
