#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie; export SC=sceny5.json
node kol/zl.mjs noc2 nowe kol/$1 m3,g-seki-15; node kol/zl.mjs kat nowe kol/$1 s0
unset SC; node kol/zl.mjs cien nowe kol/$1 m3; export SC=sceny5.json; node kol/zl.mjs cien nowe kol/$1 g-seki-15; node kol/zl.mjs slonce,klinika nowe kol/$1 m3
