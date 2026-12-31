cd /tmp/claude-0/s/999399459739/scratchpad/v2243c
timeout 800 node gra2.ts $PWD/dist-pr $PWD/pr pr > gra-pr.log 2>&1
timeout 600 node gra2.ts $PWD/dist-old $PWD/old old > gra-old.log 2>&1
echo koniec
