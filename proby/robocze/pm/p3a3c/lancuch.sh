#!/bin/bash
# czeka na build (nazwany dist-przed, choć zbudowany z gałęzi), potem serie „po” i „przed”
cd /tmp/claude-0/s/999399459739/scratchpad/pm/p3a3c
until grep -q "^KONIEC" bud-dist-przed.log; do sleep 5; done
grep -q "^KONIEC 0" bud-dist-przed.log || { echo "build padł"; exit 1; }
rm -rf dist-po; mv dist-przed dist-po; mv dist-przed.sha dist-po.sha
ln -sfn ../p3a3b/dist-po2 dist-przed; echo "4bf0ef63e (p3a3b po ocenie; ściany jak w main a8fdf57a8)" > dist-przed.sha
./seria.sh dist-po po > seria-po.log 2>&1
./seria.sh dist-przed przed > seria-przed.log 2>&1
echo GOTOWE
