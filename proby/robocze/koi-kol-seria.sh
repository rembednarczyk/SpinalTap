#!/bin/bash
# koi-kol-seria.sh <nr próby>
cd /tmp/claude-0/s/999399459739/scratchpad/pm/koi1; ./bud.sh /tmp/claude-0/s/999399459739/scratchpad/pm/koi1/dist-kolor; git -C /home/user/SpinalTap/.claude/worktrees/koi rev-parse HEAD | tee dist-kolor.sha > dist-kolor/sha.txt; mkdir -p kol$1
N="weather=rain&look=full,elewacje&crowd=off&traffic=off"; D="weather=clear&look=full,elewacje&crowd=off&traffic=off"
H="/home/user/bin/seki-heavy timeout 900 node zdj-fin.mjs"
$H /tmp/claude-0/s/999399459739/scratchpad/pm/koi1/dist-kolor kol$1 22 "$N" s10,bruk,k40+karp
$H /tmp/claude-0/s/999399459739/scratchpad/pm/koi1/dist-kolor kol$1 13 "$D" s10,k40+karp
echo koniec
