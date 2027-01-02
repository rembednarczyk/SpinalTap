#!/bin/bash
# film4.sh: "dziś" z film1.mp4 i z bazy (przerwania), "nowe" ze świeżej strony; po 4 ujęcia na przebieg
D=/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie; W=/home/user/SpinalTap/.claude/worktrees/dobycie; cd $D; H=/home/user/bin/seki-heavy
if [ ! -d kl-przed/przerw-unik ]; then
  mkdir -p baza && git -C $W archive $(git -C $W merge-base HEAD origin/main) packages tools/character-preview package.json tsconfig.base.json ':!packages/app/public' ':!packages/*/test' | tar -x -C baza
  for p in $W/packages/* $W/tools/character-preview; do q=$D/baza${p#$W}; [ -d $p/node_modules ] && ln -sfn $p/node_modules $q/node_modules; done
  $H timeout 600 node narz.mjs build $D/baza $D/strona-przed; $H timeout 850 node narz.mjs shoot $D/strona-przed $W film.json $D/kl-przed przerw; fi
$H timeout 600 node narz.mjs build $W $D/strona-po
for g in "przerw" "karabin" "ostrze palka-stoi" "palka-bieg palka-kuca policjant zmiana" "ganger pistolet-stoi" "pistolet-bieg pistolet-kuca" "oczy"; do $H timeout 850 node narz.mjs shoot $D/strona-po $W film.json $D/kl-po $g; done
