#!/bin/bash
O=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada; cd /home/user/SpinalTap/.claude/worktrees/obsada; P=tools/animations/src/porownaj/film
sed -i 's|^  \.\.\.of("setsuko".*|&\n  { ...of("kaito", "Kaito", [WAKES])[0]!, seconds: 0.7 }, { ...of("sachiko", "Sachiko", [WAKES])[0]!, seconds: 0.7 },|' $P/shots.ts
cat > $O/dom/kw-in.sh <<'I'
F="node tools/animations/src/porownaj/film/film.ts /root/mixamo /tmp/claude-0/s/999399459739/scratchpad/ruch/obsada/dom/kw --obsada --ujecia 38,39"
timeout 200 $F --kolumna dzis --obrys && timeout 200 $F --kolumna nowe --obrys && timeout 300 $F --kolumna dzis && timeout 300 $F --kolumna nowe && $F --ark /tmp/claude-0/s/999399459739/scratchpad/ruch/obsada/dom/kw.png
I
$O/sam.sh timeout 880 bash $O/dom/kw-in.sh; git checkout -- $P/shots.ts; echo KONIEC
