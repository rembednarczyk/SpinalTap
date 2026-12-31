# 1) build z HEAD do dist-po  2) trójkąty telefonu przed/po  3) kadry po (r4b) i brakujące przed (r4p)
bash /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/zbuduj4.sh; cd /tmp/claude-0/s/999399459739/scratchpad/pm/fokna
S(){ /home/user/bin/seki-heavy timeout 900 node ../zdj.mjs "$@"; }
S /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/dist-po /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/r4b/low "weather=rain&quality=low&look=full,elewacje" 22 setka,siec,ramen,zdobienia,prog,koi r4-kadry.json
S /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/dist-po /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/r4b/high "weather=rain&quality=high&look=full,elewacje" 22 zdobienia,prog,koi,setka r4-kadry.json
S /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/dist-po /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/r4b/dzien "weather=clear&quality=high&look=full,elewacje" 13 siec,zdobienia r4-kadry.json
S /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/dist-po /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/r4b/full "weather=rain&quality=high&look=full" 22 prog,zdobienia r4-kadry.json
S /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/dist-r3 /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/r4p/low "weather=rain&quality=low&look=full,elewacje" 22 setka,siec,ramen,koi r4-kadry.json
S /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/dist-r3 /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/r4p/high "weather=rain&quality=high&look=full,elewacje" 22 koi r4-kadry.json
S /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/dist-r3 /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/r4p/dzien "weather=clear&quality=high&look=full,elewacje" 13 siec r4-kadry.json
for d in dist-r3 dist-po; do for q in "" "&look=full,elewacje"; do /home/user/bin/seki-heavy timeout 600 node trojkaty.mjs /tmp/claude-0/s/999399459739/scratchpad/pm/fokna/$d "$q"; done; done
echo KONIEC
