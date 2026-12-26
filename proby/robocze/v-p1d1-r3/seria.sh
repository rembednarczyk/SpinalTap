cd /tmp/claude-0/s/999399459739/scratchpad/v-p1d1-r3
H="/home/user/bin/seki-heavy timeout 900 node"
while ! grep -q '^kod' build-main.log; do sleep 5; done
$H s.mjs po F > out/F.log 2>&1
$H ref.mjs > out/ref.log 2>&1
CZ=1 $H s.mjs po R > out/R1.log 2>&1
CZ=2 $H s.mjs po R > out/R2.log 2>&1
$H c.mjs po high,medium,low > out/c-po.log 2>&1
$H s.mjs po A > out/A.log 2>&1
$H c.mjs main high,medium,low > out/c-main.log 2>&1
echo koniec > out/koniec
