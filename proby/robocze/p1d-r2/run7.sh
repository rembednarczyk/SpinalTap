S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/p1d-r2; H=/home/user/bin/seki-heavy
P="weather=rain&look=full,elewacje"
while kill -0 2709 2>/dev/null; do sleep 3; done
(cd /home/user/SpinalTap/.claude/worktrees/farba && $H pnpm build) > out/build7.log 2>&1
grep -q "built in" out/build7.log || { echo ZLE > out/koniec7; exit 1; }
rm -rf /tmp/claude-0/s/999399459739/scratchpad/pm/p1d/dist-r2
cp -r /home/user/SpinalTap/.claude/worktrees/farba/packages/app/dist $S/pm/p1d/dist-r2
$H timeout 900 node raw.mjs $S/pm/p1d/dist-r2 $S/p1d-r2/out/r7- "$P" 22 zdobienia,prog,mega,dachy,m0,rynek > out/r7.log 2>&1
$H timeout 900 node raw.mjs $S/pm/p1d/dist-r2 $S/p1d-r2/out/d7- "$P" 13 zdobienia,mega > out/d7.log 2>&1
$H timeout 900 node raw.mjs $S/pm/p1d/dist-r2 $S/p1d-r2/out/r7- "$P" 22 kowalska > out/r7b.log 2>&1
cd v3
$H timeout 900 node d.mjs > out/d.log 2>&1
$H timeout 900 node noparam.mjs galaz > out/n2.log 2>&1
echo koniec > ../out/koniec7
