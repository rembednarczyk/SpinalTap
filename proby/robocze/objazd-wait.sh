# objazd-wait.sh <plik> <wzorzec>
for i in $(seq 1 23); do grep -qE "$2" "$1" 2>/dev/null && break; sleep 10; done; tail -${3:-12} "$1"
