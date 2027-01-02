cd /home/user/SpinalTap/.claude/worktrees/cien-c4
until grep -q KONIEC /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/c4r3-settle.log; do sleep 3; done
H=/home/user/bin/seki-heavy; D=$PWD/packages/app/dist; P=/tmp/claude-0/s/999399459739/scratchpad/pm/c4/dist-po
$H timeout 600 node /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/c4r3-rynek.mjs $D nowe > /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/c4r3-rynek.log 2>&1
$H timeout 600 node /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/c4r3-rynek.mjs $D dawne "&shading=dawne" >> /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/c4r3-rynek.log 2>&1
$H timeout 600 node /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/c4r3-rynek.mjs $P runda2 >> /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/c4r3-rynek.log 2>&1
echo KONIEC >> /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/c4r3-rynek.log
