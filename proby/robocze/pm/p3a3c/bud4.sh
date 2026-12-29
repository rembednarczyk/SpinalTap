# bud4.sh <n>: build i 5 kadrów próby
O=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3c; cd $O
bash bud.sh dist-r7 && /home/user/bin/seki-heavy timeout 900 node zdj.mjs dist-r7 r7/$1 "weather=rain&crowd=off&traffic=off&look=full,elewacje" 22 ${2:-front8,bok5,ulica13,kart3,attyka} kadry4.json
echo KONIEC
