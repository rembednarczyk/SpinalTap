cd /tmp/claude-0/s/999399459739/scratchpad
P="weather=rain&look=full,elewacje&crowd=off&traffic=off"; F="weather=rain&look=full&crowd=off&traffic=off"
/home/user/bin/seki-heavy timeout 900 node lampiony-r2-zdj.mjs pm/lampiony/dist-r2 pm/lampiony/r2-po "$P" 22 ry22,ry50,kr22,bok22,dep60,lit22
/home/user/bin/seki-heavy timeout 900 node lampiony-r2-zdj.mjs pm/lampiony/dist-r2 pm/lampiony/r2-po "$P" 22 dep14,dep22,dep30,dep40,dep50,ry60
/home/user/bin/seki-heavy timeout 900 node lampiony-r2-zdj.mjs pm/lampiony/dist-r2 pm/lampiony/r2-full "$F" 22 ry22,kr22,dep22,dep60,bok22
echo koniec
