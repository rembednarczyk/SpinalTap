cd /tmp/claude-0/s/999399459739/scratchpad/pm/kucanie
./mierz.sh $1 ${2:-60} stoj | grep -v passed; python3 -I kolst.py $1.json; python3 -I sum.py $1.json
