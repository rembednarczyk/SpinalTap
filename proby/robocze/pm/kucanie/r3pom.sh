cd /tmp/claude-0/s/999399459739/scratchpad/pm/kucanie
./obrot.sh q3o > q3o.log 2>&1; ./stop.sh q3s > q3s.log 2>&1
./mierz.sh q3p90 60 kucki-90 > q3p.log 2>&1; ./mierz.sh q3p270 60 kucki-270 >> q3p.log 2>&1
python3 -I sl.py q3p90.json >> q3p.log; python3 -I sl.py q3p270.json >> q3p.log; echo KONIEC >> q3p.log
