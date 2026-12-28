cd "$(dirname "$0")"; blender -b --factory-startup -P mural.py 2>&1 | grep -i "error:\|line " & bash wyp.sh rzezba plaska; wait; python3 maluj.py; echo GOTOWE
