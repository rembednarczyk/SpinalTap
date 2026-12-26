bash /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/r5/bud.sh /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/dist-r5
cp /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/r5/bud.log /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/r5/bud5.log
bash /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/r5/zdj5.sh p3b2/dist-r5 p3b2/r5/po
cd /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/..
/home/user/bin/seki-heavy timeout 900 node zdj.mjs p3b2/dist-r5 p3b2/r5/m5 "weather=clear&look=full,elewacje" 22 mu0,mu1,mu2 p3b2/r5/k5.json
/home/user/bin/seki-heavy timeout 900 node zdj.mjs p3b2/dist-r4 p3b2/r5/m4 "weather=clear&look=full,elewacje" 22 mu0,mu1,mu2 p3b2/r5/k5.json
/home/user/bin/seki-heavy timeout 900 node p3b2/zero.mjs p3b2/dist-r5 p3b2/r5/z5 'weather=clear' 22 polnoc,gora
echo WSZYSTKO
