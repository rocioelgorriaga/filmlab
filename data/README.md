# Datos reales (en preparación)

El sitio todavía usa `src/data/films.json` simulado. Esta carpeta junta los datos reales
hasta que estén completos (metadata + métricas visuales del piloto).

| Archivo | Qué es | Cómo se genera |
| --- | --- | --- |
| `seed/competitions-2025.csv` | Competencias oficiales 2025 (Cannes, Venecia, Berlín, San Sebastián, Locarno) y ganadoras. Columna `imdb_id` opcional para forzar la coincidencia cuando el título es ambiguo | A mano, desde los sitios de cada festival |
| `tmdb/competitions-2025.json` | Metadata de TMDB por película (id, duración, países, directores, géneros) | GitHub → Actions → "Fetch TMDB metadata" → Run workflow |
| `tmdb/competitions-2025-review.md` | Coincidencias que hay que revisar a mano | Lo genera el mismo workflow |

| `palettes/<film_id>.json` | Paleta característica, brillo y saturación (nivel Paleta) | GitHub → Actions → "Compute palettes from TMDB images", o fotos de prensa con `Calcular paletas.command` |

La key de TMDB vive como secreto del repo (`TMDB_API_KEY`), nunca en el código.
Atribución requerida: "This product uses the TMDB API but is not endorsed or certified by TMDB."
