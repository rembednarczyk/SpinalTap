S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/p1d-r2; H=/home/user/bin/seki-heavy
P="weather=rain&look=full,elewacje"
$H timeout 900 node raw.mjs $S/pm/p1d/dist-r2 $S/p1d-r2/out/r4- "$P" 22 zdobienia,prog,mega,dachy,m0,rynek > out/r4.log 2>&1
$H timeout 900 node raw.mjs $S/pm/p1d/dist-r2 $S/p1d-r2/out/d4- "$P" 13 zdobienia,mega > out/d4.log 2>&1
cd v3
$H timeout 900 bash -c "node b.mjs; node c.mjs; node e.mjs '{\"x\":312,\"z\":-83}'" > out/bce.log 2>&1
$H timeout 900 node d.mjs > out/d.log 2>&1
$H timeout 900 node f.mjs full high,medium,low 0 1 > out/f-po.log 2>&1
$H timeout 900 node f.mjs full high,medium,low 0 0 main > out/f-przed.log 2>&1
$H timeout 900 node noparam.mjs main > out/n1.log 2>&1
$H timeout 900 node noparam.mjs galaz > out/n2.log 2>&1
echo koniec > out/koniec
