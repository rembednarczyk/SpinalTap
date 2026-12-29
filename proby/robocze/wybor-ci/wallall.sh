S=/tmp/claude-0/s/999399459739/scratchpad/wybor-ci
for a in "a10cabd51 old" "a10cabd51 gate" "ba2e4d285 old" "ba2e4d285 gate"; do /home/user/bin/seki-heavy timeout 900 bash $S/wall.sh $a; done; echo KONIEC >> $S/wall.txt
