cd /tmp/claude-0/s/999399459739/scratchpad/pm/kucanie
./mierz.sh $1 ${2:-60} kucki-obrot | grep -v passed; python3 -I obr5.py $1.json
