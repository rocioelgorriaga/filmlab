# Piloto (Etapa 0): métricas visuales de 10 películas

Corre en tu computadora, sobre archivos de video que tengas derecho a procesar.
No sube videos ni guarda fotogramas: solo escribe números y colores en `data/pilot/metrics/`.

## Preparar (una vez)
1. Instalar ffmpeg: en Mac `brew install ffmpeg`; en Windows `winget install ffmpeg`.
2. En la carpeta del repo:
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate        # Windows: .venv\Scripts\activate
   pip install -r etl/requirements.txt
   ```
3. Copiar `data/pilot/videos.local.example.csv` como `data/pilot/videos.local.csv`
   y completar la ruta de cada archivo de video. Ese archivo no se sube al repo.

## Correr
```bash
# Probar primero con una película y sin ASL (rápido):
python etl/visual_metrics.py --pilot data/pilot/pilot-2025.csv --videos data/pilot/videos.local.csv --only cannes-2025-alpha --no-asl

# Todas, con ASL (lento: detecta cada corte de cada película):
python etl/visual_metrics.py --pilot data/pilot/pilot-2025.csv --videos data/pilot/videos.local.csv
```
Si la duración del archivo difiere más de 5 minutos de la de TMDB, el script avisa:
puede no ser la película completa.

Después: `git add data/pilot/metrics && git commit -m "Métricas del piloto" && git push`.

## Criterios de decisión (PRD v1.1, Etapa 0)
| Decisión | Criterio |
| --- | --- |
| Fuente de video | ≥8 de 10 películas procesadas sin errores ni avisos de duración |
| ASL | Valores razonables y, donde haya dato, cerca de Cinemetrics |
| Valor de los datos | ≥3 patrones visibles que justifiquen presets |
