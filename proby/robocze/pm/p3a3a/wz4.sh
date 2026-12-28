P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a; cd /tmp/claude-0/s/999399459739/scratchpad/wizja
s() { /home/user/bin/seki-heavy timeout 600 node shot.mjs pelna-moc zdobienia $P/zdj/wzor-$1.png --w 1280 --h 720 --p "kam=$2" > $P/wz-$1.log 2>&1; echo "rc=$?" >> $P/wz-$1.log; }
s wprost 322.6,6.2,75.7,322.6,6.2,72.5,60
s ostry 327.2,6.2,73.7,320.6,6.1,72.5,50
