#!/bin/bash
D=/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie; W=/home/user/SpinalTap/.claude/worktrees/dobycie; cd $D; H=/home/user/bin/seki-heavy
while [ ! -e slady.ok ]; do sleep 3; done
[ -d baza/tools/character-preview/node_modules ] || ln -sfn $W/packages/app/node_modules baza/tools/character-preview/node_modules
$H timeout 600 node narz.mjs build $D/baza $D/strona-przed; $H timeout 850 node narz.mjs shoot $D/strona-przed $W film.json $D/kl-przed przerw-unik przerw-cios2 przerw-smierc; for v in przed po; do $H timeout 850 node narz.mjs shoot $D/strona-$v $W film.json $D/kl-$v przerw-drabina; done
python3 zloz2.py
