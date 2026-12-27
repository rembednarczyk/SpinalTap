cd /tmp/claude-0/s/999399459739/scratchpad/tulow2
while ! grep -q KONIEC r2-dalej.log; do sleep 2; done
bash r2-f.sh k5 hana bieg-przod,bieg-bok
bash r2-f.sh k5 ulica-k bieg-przod
bash r2-f.sh k5 hina bieg-przod
bash r2-f.sh k5 seki bieg-przod,sprint-bok
echo DODANE
