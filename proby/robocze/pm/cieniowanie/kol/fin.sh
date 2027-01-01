#!/bin/bash
# fin.sh <nazwa>: dzień (gra z pogodą bez deszczu), potem noc
cd /tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie
node kol/zl.mjs rzadA nowe kol/$1 rzad; export SC=sceny5.json; node kol/zl.mjs cien nowe kol/$1 g-seki-15; node kol/zl.mjs slonce,klinika nowe kol/$1 m3; node kol/zl.mjs noc2 nowe kol/$1 m3,g-seki-15
