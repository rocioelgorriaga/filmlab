# filmlab — PRD v1.2: cambios respecto a v1.1

Fecha: 10/12/2026. El resto del PRD v1.1 (`docs/PRD-v1.1.md`) sigue vigente.

## Por qué
El piloto (Etapa 0) mostró que no hay una fuente accesible y legítima de películas completas
para las competencias 2025. El método se validó con tres películas de dominio público
(ver `data/pilot/VALIDATION.md`).

## Dos niveles de datos
| Nivel | Fuente | Métricas | Cobertura |
| --- | --- | --- | --- |
| **Paleta** | 15–20 fotos de prensa oficiales por película | Paleta característica (hasta 5 colores), brillo y saturación promedio | Las 96 películas de las competencias |
| **Huella** | Película completa (screeners con permiso) | 48 tramos de color y brillo, variación de color, ASL | Crece a medida que llegan los screeners |

- El scatter usa métricas de Paleta para todas las películas. Las métricas que solo existen con Huella
  (ASL, variación de color) aparecen solo para las películas con análisis completo.
- Cada película indica de qué nivel salen sus datos; "About the data" explica la diferencia y el sesgo
  de las fotos de prensa (las elige la distribuidora).

## Color característico (opción B)
El color de cada tramo y de la Paleta es el **característico**, no el de mayor superficie:
`sqrt(superficie) × (1 + croma / 20)`, entre colores que ocupan al menos el 5% de la imagen,
ignorando sombras profundas y uniendo colores indistinguibles (ΔE < 10).

## Fuera de alcance (sin cambios)
No se publican imágenes ni fotogramas. No se usan copias no autorizadas.
