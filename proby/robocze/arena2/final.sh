cd /home/user/SpinalTap/.claude/worktrees/arena2; S=/tmp/claude-0/s/999399459739/scratchpad/arena2
pnpm podglad --stop
echo "== zimny"; time timeout 600 pnpm podglad --arena stop --out $S/kon
echo "== ciepły chod"; time timeout 600 pnpm podglad --arena chod --out $S/kon
echo "== ciepły cios"; time timeout 600 pnpm podglad --arena cios --out $S/kon
echo "== drugi raz"; time timeout 600 pnpm podglad --arena stop cios --out $S/kon2
free -m | head -2; ps -eo ppid,pid,rss,args | awk -v p="$(sed 's/.*"pid":\([0-9]*\).*/\1/' reports/podglad/stan.json)" '$2==p||$4~/chrome-headless/{s+=$3} END{print "MB (wszystkie przegladarki maszyny)",s/1024}'
