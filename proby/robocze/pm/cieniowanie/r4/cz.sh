# cz.sh <log>: do 230 s na KONIEC
for i in $(seq 1 46); do grep -q KONIEC $1 2>/dev/null && break; sleep 5; done; tail -3 $1
