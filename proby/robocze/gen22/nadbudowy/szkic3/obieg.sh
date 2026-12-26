set -e
cd "$(dirname "$0")"; python3 lata.py
for w in ${1:-A B}; do WAR=$w node licz2.mjs > licz-$w.txt 2>&1; grep suma licz-$w.txt; grep -E "POZA|PONAD|WISZ|ROZP" licz-$w.txt | cut -c1-200 || true
/home/user/bin/seki-heavy env WAR=$w node rys.mjs kn-$w.json | tail -1; done
