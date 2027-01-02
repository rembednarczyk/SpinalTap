K=/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie; cd /home/user/SpinalTap/.claude/worktrees/kucanie
until grep -q "^GOTOWE" $K/zrob3.log; do sleep 5; done
/home/user/bin/seki-heavy timeout 800 node tools/animations/src/porownaj/film/film.ts /root/mixamo $K/klatki --kucanie --out $K/film3.mp4 --ark $K/ark3.png > $K/zloz3.log 2>&1; echo ZLOZONE $? >> $K/zloz3.log
