#!/bin/bash
# Doble clic en el Finder para correr el piloto de métricas visuales (macOS).
# Usa la lista y las rutas locales de data/pilot/*.local.csv (no se suben al repo).
cd "$(dirname "$0")" || exit 1
echo "== filmlab: piloto de métricas visuales =="

echo "Actualizando el proyecto…"
git pull --ff-only || echo "(No pude actualizar desde GitHub; sigo con la versión que hay.)"

if [ ! -x .venv/bin/python3 ]; then
  echo "Preparando el entorno de Python (solo la primera vez)…"
  python3 -m venv .venv
  .venv/bin/pip install --upgrade pip
  .venv/bin/pip install --only-binary=:all: -r etl/requirements.txt
fi

LIST=data/pilot/validation.local.csv
[ -f "$LIST" ] || LIST=data/pilot/pilot-2025.csv
echo "Lista de películas: $LIST"

caffeinate -i .venv/bin/python3 etl/visual_metrics.py --pilot "$LIST" --videos data/pilot/videos.local.csv --asl-compare

open data/pilot/metrics
echo
echo "Listo. Se abrió la carpeta con los resultados. Podés cerrar esta ventana."
read -n 1 -s -r -p "Apretá cualquier tecla para cerrar…"
