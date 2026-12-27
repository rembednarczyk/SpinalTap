# czeka na GOTOWE w pliku, najwyżej 110 s
for i in $(seq 55); do grep -q GOTOWE $1 2>/dev/null && { cat $1; exit; }; sleep 2; done; echo jeszcze
