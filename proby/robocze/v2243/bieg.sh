cd /tmp/claude-0/s/999399459739/scratchpad/v2243
Q="weather=rain&quality=high&crowd=off&traffic=on&look=full,elewacje"
timeout 900 node gra.ts /tmp/claude-0/s/999399459739/scratchpad/drzewa-gen/dist-wiatr /tmp/claude-0/s/999399459739/scratchpad/v2243/przed "$Q" pomiar > pomiar-high.log 2>&1
timeout 600 node gra.ts /tmp/claude-0/s/999399459739/scratchpad/drzewa-gen/dist-wiatr /tmp/claude-0/s/999399459739/scratchpad/v2243/przed "$Q&traffic=off" film > film-przed.log 2>&1
timeout 600 node gra.ts /tmp/claude-0/s/999399459739/scratchpad/v2243/dist-fix /tmp/claude-0/s/999399459739/scratchpad/v2243/po "$Q&traffic=off" film > film-po.log 2>&1
timeout 700 node gra.ts /tmp/claude-0/s/999399459739/scratchpad/drzewa-gen/dist-wiatr /tmp/claude-0/s/999399459739/scratchpad/v2243/low "${Q/high/low}" pomiar > pomiar-low.log 2>&1
echo koniec > koniec.txt
