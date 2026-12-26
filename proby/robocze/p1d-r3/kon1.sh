S=/tmp/claude-0/s/999399459739/scratchpad; R=$S/p1d-r3; H=/home/user/bin/seki-heavy; cd $R
$H timeout 900 node raw.mjs $R/dist2 $R/out/gd- "weather=clear&look=full,elewacje" 13 zdobienia,mega > gd.log 2>&1
cd $R/v; $H timeout 900 node s.mjs po B > out/po-B2.log 2>&1
cd $R; $H timeout 900 node raw.mjs $R/dist2 $R/out/g- "weather=rain&look=full,elewacje" 22 kowalska > gk.log 2>&1
echo koniec > kon1.koniec
