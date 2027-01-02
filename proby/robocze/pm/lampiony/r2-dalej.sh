until grep -q koniec /tmp/claude-0/s/999399459739/scratchpad/pm/lampiony/r2-zdj.log; do sleep 3; done
bash /tmp/claude-0/s/999399459739/scratchpad/pm/lampiony/r2-bud.sh; cd /tmp/claude-0/s/999399459739/scratchpad; grep -q "kod 0" pm/lampiony/r2-bud.log || exit 1
/home/user/bin/seki-heavy timeout 900 node lampiony-r2-zdj.mjs pm/lampiony/dist-r2 pm/lampiony/r2-kon "weather=rain&look=full,elewacje&crowd=off&traffic=off" 22 dep30,dep35,dep40,dep50,sciana
echo koniec
