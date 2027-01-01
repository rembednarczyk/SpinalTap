for i in $(seq 1 11); do grep -q "^czas:\|BŁĄD\|Error" $1 && break; sleep 10; done; tail -1 $1 | cut -c1-100
