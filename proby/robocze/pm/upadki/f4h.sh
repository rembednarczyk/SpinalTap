cd /home/user/SpinalTap/.claude/worktrees/upadki
while ! grep -q KONIEC /tmp/claude-0/s/999399459739/scratchpad/pm/upadki/f4d.log 2>/dev/null; do sleep 5; done
/home/user/bin/seki-heavy timeout 500 node tools/animations/src/porownaj/film/film.ts /root/mixamo /tmp/claude-0/s/999399459739/scratchpad/pm/upadki/klatki --upadki --out /tmp/claude-0/s/999399459739/scratchpad/pm/upadki/film4.mp4 --ark /tmp/claude-0/s/999399459739/scratchpad/pm/upadki/ark4.png > /tmp/claude-0/s/999399459739/scratchpad/pm/upadki/f4h.log 2>&1 && echo FILM >> /tmp/claude-0/s/999399459739/scratchpad/pm/upadki/f4h.log
