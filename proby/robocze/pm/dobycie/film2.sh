#!/bin/bash
# dwie wersje, po 4 ujęcia na przebieg przeglądarki
D=/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie; W=/home/user/SpinalTap/.claude/worktrees/dobycie; cd $D; rm -f film.ok; : > film.log
H=/home/user/bin/seki-heavy
$H timeout 600 node narz.mjs build $D/baza $D/strona-przed >> film.log 2>&1 || exit 1
for g in "oczy zmiana" "pistolet karabin" "ostrze palka" "policjant ganger"; do for v in przed po; do $H timeout 850 node narz.mjs shoot $D/strona-$v $W film.json $D/kl-$v $g >> film.log 2>&1; done; done
python3 zloz.py >> film.log 2>&1; touch film.ok
NOB=1 $H timeout 400 ./run.sh zmiana.json slad3 >> film.log 2>&1
cd $W && SHA=$(git rev-parse HEAD) && $H timeout 850 pnpm --filter ./packages/app exec vite build --outDir $D/dist-po --emptyOutDir > $D/dist.log 2>&1 && echo $SHA > $D/dist-po.sha; touch $D/dist.ok
