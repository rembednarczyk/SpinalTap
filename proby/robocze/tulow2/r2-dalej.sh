cd /tmp/claude-0/s/999399459739/scratchpad/tulow2
while pgrep -f r2-gra.mjs >/dev/null || ! grep -q WSZYSTKO r2-wszystko.log; do sleep 3; done
bash r2-f.sh k4 hana chod-przod-blisko
bash r2-f.sh k4 salaryman bieg-przod,rusza-bok
bash r2-f.sh k4 bandyta bieg-przod,chod-bok
bash r2-f.sh k4 sachiko chod-przod,bieg-bok
echo KONIEC
