#!/bin/bash
# dwie wersje, po 4 ujęcia na przebieg przeglądarki
D=/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie; W=/home/user/SpinalTap/.claude/worktrees/dobycie; cd $D; rm -f film.ok
H=/home/user/bin/seki-heavy
$H timeout 600 node narz.mjs build $W $D/strona-po > film.log 2>&1
mkdir -p $D/baza && git -C $W archive $(git -C $W merge-base HEAD origin/main) packages tools/character-preview package.json tsconfig.base.json ':!packages/app/public' ':!packages/*/test' | tar -x -C $D/baza
for p in $W/packages/* $W/tools/character-preview; do q=$D/baza${p#$W}; [ -d $p/node_modules ] && ln -sfn $p/node_modules $q/node_modules; done
$H timeout 600 node narz.mjs build $D/baza $D/strona-przed >> film.log 2>&1
for v in przed po; do for g in "pistolet" "karabin" "ostrze" "palka" "zmiana policjant" "ganger" "oczy"; do $H timeout 850 node narz.mjs shoot $D/strona-$v $W film.json $D/kl-$v $g >> film.log 2>&1; done; done
python3 zloz.py >> film.log 2>&1; touch film.ok
