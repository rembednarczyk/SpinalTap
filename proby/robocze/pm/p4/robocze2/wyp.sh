cd "$(dirname "$0")"; for w in $@; do blender -b --factory-startup -P wypiek.py -- $w 1024 2>&1 | grep "RAZEM\|Error\|line "; python3 tekst.py $w; done; python3 sklad.py
