# Cine Data Lab — PRD del MVP (v1.1)

**Estado:** Borrador · **Idioma de la plataforma:** Inglés (alcance global) · **Alcance:** MVP con películas de la competencia oficial de festivales Clase A

## Cambios respecto a v1.0

- Se elimina todo lo basado en subtítulos (WPM, silencio, densidad de diálogo): las métricas no eran válidas para películas subtituladas y el origen de los archivos era incierto.
- El dataset pasa de "100 ganadoras" a "películas de la competencia oficial", con "Ganadora" como atributo (da un grupo de comparación).
- Se agrega una **Etapa 0 (piloto de 10 películas)** que decide la fuente de datos y el alcance de las métricas.
- El ASL queda **condicionado** a conseguir video completo (Opción A); si no, pasa a v1.1 (Opción B).
- Ajustes de visualización y reemplazo de Supabase por JSON estático.
- Validación con umbrales iniciales y plan de lanzamiento.

## 1. Visión general y propuesta de valor

- **Problema:** las plataformas de cine actuales (IMDb, Letterboxd) se centran en calificaciones, sinopsis y listas, sin permitir explorar o comparar películas según sus patrones estéticos y de ritmo visual.
- **Solución:** un laboratorio web interactivo donde los usuarios filtran, cruzan y comparan métricas visuales del cine.
- **Público objetivo:** cinéfilos, estudiantes y críticos de cine, y entusiastas de la visualización de datos.
- **Hipótesis a validar:** ¿le interesa a la gente explorar el cine por su estructura visual?

## 2. Dataset semilla

- **Criterio:** largometrajes de la **competencia oficial** de los festivales. Se excluyen secciones paralelas (Un Certain Regard, Orizzonti, Panorama, etc.), fuera de competencia y cortos.
- **Festivales (lista cerrada, a confirmar):** Cannes, Venecia, Berlín, San Sebastián y Locarno. Otros Clase A, en v1.1+.
- **Ediciones:** una edición por festival (~90–100 películas) o dos (~190) si el pipeline queda automatizado. Se decide al cierre de la Etapa 0. Con una sola edición, Año y Década pierden sentido como ejes.
- **Atributos de metadata (TMDB):** duración, año de estreno, país, director, género/formato (documental y animación incluidos, con etiqueta), festival, edición y **ganadora sí/no**.
- **Métricas visuales:**
  - Paleta de color dominante (HEX), luminosidad y saturación, calculadas a partir de frames muestreados.
  - **ASL** (duración promedio de plano), calculado con una pasada completa de detección de cortes. Condicionado a acceso a video (ver Etapa 0).

## 3. Etapas

### Etapa 0 — Piloto (10 películas)

Pipeline completo de punta a punta sobre 10 películas para decidir fuente de datos y alcance. Los números son criterios iniciales, a ajustar.

| Decisión | Criterio | Resultado |
| :---- | :---- | :---- |
| Fuente de frames (color, luminosidad, saturación) | ≥8 de 10 películas con ≥300 capturas repartidas parejo en el metraje; términos de uso revisados | Cumple: Etapa 1 con color. No cumple: buscar otra fuente o replantear |
| ASL | Video completo disponible para las películas, o cobertura suficiente en Cinemetrics | Cumple: Opción A (ASL en el MVP). No cumple: Opción B (ASL a v1.1) |
| Valor de los datos | Se identifican ≥3 patrones visibles que justifiquen presets | Cumple: seguir. No cumple: revisar métricas |
| Tamaño del dataset | Pipeline automatizado | Sí: 2 ediciones (~190). No: 1 edición (~95) |

### Etapa 1 — MVP

Dataset completo, metadata TMDB y métricas visuales (con o sin ASL según Etapa 0), más las funcionalidades de la sección 4.

### Etapa 2 — v1.1+ (según validación)

Más ediciones y festivales, métricas adicionales y, si no entró en el MVP, ASL.

## 4. Funcionalidades del MVP (Etapa 1)

### 4.1 Explorador libre (scatter plot interactivo)

- **Ejes dinámicos:** duración, luminosidad, saturación, variación de color a lo largo de la película, ASL (si aplica) y año (solo con dos ediciones).
- **Color/agrupación:** Festival, País, Género/Formato, Ganadora sí/no y Década (solo con dos ediciones). Director no se usa para colorear: se accede por búsqueda o resaltado.
- **Presets:** 3 a 4 botones rápidos definidos con los datos del piloto, no a priori.
- **Inspección:** tooltip con métricas clave; clic para aislar la película o abrir su Huella.

### 4.2 Huella de la Película

- Línea de tiempo normalizada en 48 segmentos con barras de color HEX dominante y curva de luminosidad.
- **Comparador A vs. B (stretch):** apilar dos películas para contrastar su estructura visual. Entra en el MVP si la Huella resulta sólida y el tiempo lo permite.

### 4.3 Utilidades globales de UX

- **Buscador:** autocompletado por título o director.
- **Estado compartible en URL:** ejes activos, filtros y películas seleccionadas.
- **Exportación a PNG** con la marca del proyecto.
- **About the data + glosario:** cómo se mide cada métrica, de dónde salen los datos, y definiciones simples de ASL, luminosidad y saturación.
- **Mobile y accesibilidad:** diseño responsive y paleta apta para daltonismo.

## 5. Fuera de alcance

- Métricas basadas en subtítulos o diálogo.
- Cuentas de usuario, autenticación, calificaciones, comentarios o feeds sociales.
- Secciones People (radar de ADN cinematográfico), Industry (Sankey, redes de colaboración) y Reports / Print-on-Demand.
- Carga de películas por pedido de usuarios.

## 6. Datos y arquitectura

### 6.1 Fuentes y derechos

- **TMDB:** metadata. Respetar atribución y condiciones de uso.
- **Frames:** fuente a validar en la Etapa 0. Candidata: Movie Screencaps (extracción cronológica). Las galerías curadas (FilmGrab, ShotDeck, Flim.ai, Frame Set, Shot.cafe, ScreenMusings) quedan como referencia visual por sesgo de curaduría; MovieStillsDB se descarta por mezclar material promocional.
- **Video completo:** necesario solo para ASL. Fuente por definir.
- **Regla:** se publican únicamente datos derivados (HEX, números), nunca frames. Revisar los términos de cada fuente antes de usarla, y validar los aspectos legales con asesoramiento profesional.

### 6.2 Reglas de ETL (Python)

- Muestreo de 5–10 frames por segmento (240–480 por película) para cada uno de los 48 segmentos.
- Recortar barras negras (letterbox); descartar frames negros, fundidos, logos y créditos.
- HEX dominante por k-means o mediana sobre imágenes reducidas; luminosidad y saturación normalizadas para ser comparables entre codificaciones.
- Segmentar según la duración real del archivo y contrastarla con el runtime de TMDB.
- ASL: pasada completa con detección de cortes (ej. PySceneDetect) sobre video reducido; sin guardar frames. Validar contra Cinemetrics en las películas donde exista dato.

### 6.3 Modelo de datos (JSON estático)

El ETL genera un JSON que Next.js consume en build.

| Nivel | Campos |
| :---- | :---- |
| Película | tmdb_id, título, año, duración, país, director, festival, edición, ganadora, formato/género, luminosidad media, saturación media, variación de color, ASL (si aplica) |
| Segmentos (48 por película) | índice (1–48), HEX dominante, luminosidad |

### 6.4 Frontend y hosting

Next.js con D3.js o Recharts, generación estática, desplegado en Vercel. Sin base de datos: Supabase se reevalúa en v2 si aparecen películas por pedido.

## 7. Validación del MVP (4 semanas posteriores al lanzamiento)

- **Herramienta:** Plausible o PostHog, con eventos: cambio de eje, clic en preset, apertura de Huella, copia de URL y exportación PNG.
- **Canal de feedback:** formulario de un campo ("¿qué película o festival te gustaría ver?").

| Indicador | Umbral inicial |
| :---- | :---- |
| Engagement | ≥50% de las sesiones realiza al menos una interacción |
| Profundidad | ≥25% de las sesiones abre una Huella |
| Difusión | ≥5% de las sesiones comparte URL o exporta PNG |
| Demanda | ≥20 pedidos de películas o festivales |

- **Decisión:** con 2 de 4 indicadores cumplidos, se avanza a v1.1. Con engagement por debajo del 30%, se revisa la propuesta antes de invertir más.
- **Nota:** los umbrales son hipótesis sin baseline y solo son legibles con ~300–500 sesiones.
- **Lanzamiento:** 2–3 canales (por ejemplo r/dataisbeautiful, r/TrueFilm, Letterboxd/X) con una publicación que muestre un hallazgo concreto de un preset.

## 8. Riesgos y preguntas abiertas

| Riesgo | Mitigación |
| :---- | :---- |
| Acceso a frames/video y derechos | Etapa 0; publicar solo datos derivados; revisar términos de uso |
| Cobertura insuficiente de películas recientes de autor en las fuentes | Verificar en el piloto |
| Sesgos técnicos (letterbox, codificación, HDR) | Recorte y normalización en el ETL |
| Hallazgos poco atractivos | Definir los presets con datos del piloto |
| Dependencia de TMDB | Atribución y revisión de condiciones |

**Preguntas abiertas:**

- Fuente definitiva de frames y acceso a video.
- Lista final de festivales y número de ediciones.
- Ajuste de umbrales de la Etapa 0 y de validación.
