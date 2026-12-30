O=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3c; cd $O; while ! grep -aq KONIEC-S5 seria5.log; do sleep 5; done
bash bud.sh dist-po; /home/user/bin/seki-heavy timeout 900 node zdj.mjs dist-po po5/n "weather=rain&crowd=off&traffic=off&look=full,elewacje" 22 front8,portal3,lewo45,prawo45,ulica13,kart3 kadry5.json; python3 -I ark5.py; echo KONIEC-S6
