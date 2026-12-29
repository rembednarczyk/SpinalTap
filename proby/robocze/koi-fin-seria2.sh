#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/pm/koi1; /tmp/claude-0/s/999399459739/scratchpad/pm/koi1/bud.sh /tmp/claude-0/s/999399459739/scratchpad/pm/koi1/dist-finisz; git -C /home/user/SpinalTap/.claude/worktrees/koi rev-parse HEAD > /tmp/claude-0/s/999399459739/scratchpad/pm/koi1/dist-finisz.sha; cp /tmp/claude-0/s/999399459739/scratchpad/pm/koi1/dist-finisz.sha /tmp/claude-0/s/999399459739/scratchpad/pm/koi1/dist-finisz/sha.txt
N="weather=rain&look=full,elewacje&crowd=off&traffic=off"; D="weather=clear&look=full,elewacje&crowd=off&traffic=off"
H="/home/user/bin/seki-heavy timeout 900 node zdj-fin.mjs"
$H /tmp/claude-0/s/999399459739/scratchpad/pm/koi1/dist-finisz fin 22 "$N" a10,skos,d4,s10,bruk,k10+karp
$H /tmp/claude-0/s/999399459739/scratchpad/pm/koi1/dist-finisz fin 13 "$D" a10,s10,k10+karp
$H /tmp/claude-0/s/999399459739/scratchpad/pm/koi1/dist-po-fala fin-przed 22 "$N" a10,skos,d4
$H /tmp/claude-0/s/999399459739/scratchpad/pm/koi1/dist-finisz fin-low 22 "weather=rain&quality=low&look=full,elewacje&crowd=off&traffic=off" a10
echo koniec
