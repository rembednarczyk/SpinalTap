#!/bin/bash
# pod.sh <lista> <out>: podgląd, ponawia, gdy brak pamięci
L=/tmp/claude-0/s/999399459739/scratchpad/pm/lampiony; cd /home/user/SpinalTap/.claude/worktrees/lampiony
for i in $(seq 20); do /home/user/bin/seki-heavy timeout 600 pnpm -s podglad $L/$1 --out $L/$2 > $L/$2.log 2>&1; r=$?; grep -q "wolne .* GB" $L/$2.log || break; sleep 15; done; echo "koniec $r" >> $L/$2.log
