#!/bin/bash
# fartuch.sh: jeden kadr słońca ze zmienionym shaderem; baza to runda 5 z kol/baza, na chwilę położona w worktree
K=/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie; N=/home/user/SpinalTap/.claude/worktrees/cien-kolor/packages/engine/src/npr; cd $K
mkdir -p kol/teraz; cp $N/toon-shader-light.ts $N/sheet-tones.ts kol/teraz/
sed -i 's/R.replace("cien-kolor", "cien2")/R/' kol/zywa.mjs
cp kol/baza/*.ts $N/; node kol/zywa.mjs 8793 > kol/zywa.log 2>&1 & Z=$!
sleep 3; SC=sceny5.json timeout 260 node kol/zl.mjs slonce nowe kol/r5b m3; cp kol/teraz/*.ts $N/
SC=sceny5.json timeout 120 node kol/zl.mjs slonce nowe kol/v7 m3; timeout 20 node kol/zl.mjs stop; sleep 2; kill $Z 2>/dev/null
