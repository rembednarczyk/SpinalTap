#!/bin/bash
# r.sh "<poziomy>" <zestawy>
cd "$(dirname "$0")"
for n in $1; do nice -n 10 blender -b --factory-startup -P widoki.py -- $n $2 2>&1 | grep "^REP\|^CZAS\|Error:\|line [0-9]*, in\|^Przen\|^  P" | grep -v "Not freed\|site>\|<string>\|_distutils"; done
