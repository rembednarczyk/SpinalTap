#!/usr/bin/env bash
# Kopia co 10 minut, dopóki żyje kontener. Start: setsid nohup bash $S/kopie-petla.sh >/dev/null 2>&1 &
S=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad
exec 8>$S/kopie-petla.lock; flock -n 8 || exit 0
echo $$ > $S/kopie-petla.pid
while :; do echo "$(date -u +%FT%H:%M) $(timeout 300 bash $S/kopie.sh 8>&- 2>&1 | tail -1)" >> $S/kopie-petla.log; sleep 600 8>&-; done
