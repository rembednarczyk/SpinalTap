cd /tmp/claude-0/s/999399459739/scratchpad/p1d-r3/v
H=/home/user/bin/seki-heavy
$H timeout 900 node s.mjs po B > out/po-B.log 2>&1
$H timeout 900 node low.mjs bezfarby,bezmalunku,pelny > out/low1.log 2>&1
$H timeout 900 node s.mjs po A > out/po-A.log 2>&1
$H timeout 600 node ref.mjs > out/ref.log 2>&1
$H timeout 900 node s.mjs po C > out/po-C.log 2>&1
$H timeout 900 node s.mjs przed C > out/przed-C.log 2>&1
echo koniec > out/koniec
