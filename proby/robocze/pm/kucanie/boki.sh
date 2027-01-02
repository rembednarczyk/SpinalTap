cd /tmp/claude-0/s/999399459739/scratchpad/pm/kucanie
for r in kucki-90- kucki-270-; do ./mierz.sh $1$r 60 $r | grep -v passed; python3 -I ruch3.py $1$r.json | cut -c1-210; python3 -I sl.py $1$r.json; done
