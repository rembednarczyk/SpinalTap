# waits (at most 6 min) for a quiet machine, then measures; says what the load was
for i in $(seq 72); do b=$(vmstat 5 2 | tail -1 | awk '{print $15}'); [ "$b" -ge 70 ] && break; done; echo "bezczynność przed pomiarem: $b%"
bash /tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob/r32koszt.sh; echo "bezczynność po: $(vmstat 3 2 | tail -1 | awk '{print $15}')%"
