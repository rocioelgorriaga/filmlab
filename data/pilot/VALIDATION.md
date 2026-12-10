# Piloto de validación (películas de dominio público) — 10/12/2026

Películas: Charade (1963, color), Detour (1945, b/n), Night of the Living Dead (1968, b/n).
Copias del Internet Archive / Wikimedia Commons. Resultados en `metrics/`.

| Película | ASL adaptive | ASL content | Lectura |
| --- | --- | --- | --- |
| Charade | 3,8 s (1.801 planos) | 4,3 s | Detectores coinciden; algo rápido para 1963, a confirmar con conteo manual |
| Night of the Living Dead | 5,7 s (1.004) | 5,5 s | Coinciden; plausible |
| Detour | 20,7 s (197) | 23,9 s | Coinciden pero parece alto; conteo manual pendiente |

## Hallazgos y cambios
1. Color dominante casi negro (sombras): corregido ignorando píxeles con L* < 12.
2. Cortes perdidos en blanco y negro: corregido con detección solo por luminancia (Detour 110 → 197 planos; NOTLD 539 → 1.004).
3. "Variación de color" medía también cambios de luz (b/n daba más que color): ahora usa solo a*b*.
4. Saturación HSV se inflaba en zonas oscuras: ahora es croma C* de Lab (requiere volver a correr).
5. Pendiente de decisión: la Huella de Charade sale apagada (marrones y grises). El color "dominante por superficie" representa paredes y piel, no los acentos de color. Opción: "color característico" (tamaño × croma).
