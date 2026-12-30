#!/usr/bin/env bash
# Mural „Bronka od szwów” od rzeźby do pliku gry (README.md). Ok. 2 minuty bez karty graficznej.
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p g/exr
python3 glowa_b.py >/dev/null; python3 poza1.py mural >/dev/null
blender -b --factory-startup -P mural.py >g/blender.log 2>&1
python3 maluj.py; python3 linie.py; python3 wydaj.py; python3 odcisk.py
