#!/bin/bash
# Doble clic en el Finder: calcula las Paletas a partir de las fotos de data/stills/<película>/.
cd "$(dirname "$0")" || exit 1
echo "== filmlab: Paletas desde fotos de prensa =="
git pull --ff-only || echo "(No pude actualizar desde GitHub; sigo con la versión que hay.)"
if [ ! -x .venv/bin/python3 ]; then
  echo "Preparando el entorno de Python (solo la primera vez)…"
  python3 -m venv .venv
  .venv/bin/pip install --upgrade pip
  .venv/bin/pip install --only-binary=:all: -r etl/requirements.txt
fi
# Crea las carpetas que falten (una por película de la competencia), sin tocar las que ya tienen fotos.
.venv/bin/python3 etl/palette_metrics.py --init
.venv/bin/python3 etl/palette_metrics.py
command -v node >/dev/null && node scripts/build-films.mjs || echo "(Node no está instalado: los datos del sitio se regeneran en GitHub.)"
open data/palettes 2>/dev/null
echo
echo "Listo. Se abrió la carpeta con los resultados."
read -n 1 -s -r -p "Apretá cualquier tecla para cerrar…"
