#!/bin/bash
# film5.sh: wszystkie ujęcia "nowe" od nowa, "dziś" tylko brakujące; po 4 ujęcia na przebieg, potem film3.mp4 i ark3.png
D=/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie; W=/home/user/SpinalTap/.claude/worktrees/dobycie; cd $D; H=/home/user/bin/seki-heavy
$H timeout 600 node narz.mjs build $W $D/strona-po
[ -e kl-przed/przerw-smierc2/0087.jpg ] || $H timeout 850 node narz.mjs shoot $D/strona-przed $W film3.json $D/kl-przed policjant-palka przerw-smierc2
for g in "ostrze karabin-stoi" "karabin-bieg karabin-kuca palka-stoi palka-bieg" "palka-kuca policjant zmiana" "ganger pistolet-stoi" "pistolet-bieg pistolet-kuca oczy-pistolet oczy-karabin" "oczy-ostrze oczy-palka przerw-unik przerw-cios2" "przerw-smierc przerw-drabina"; do $H timeout 850 node narz.mjs shoot $D/strona-po $W film3.json $D/kl-po $g; done
python3 zloz3.py
