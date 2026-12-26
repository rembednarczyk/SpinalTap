S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/p1d-r2; H=/home/user/bin/seki-heavy
P="weather=rain&look=full,elewacje"

(cd /home/user/SpinalTap/.claude/worktrees/farba && $H pnpm build) > out/build6.log 2>&1
grep -q "built in" out/build6.log || { echo ZLE > out/koniec5; exit 1; }
rm -rf /tmp/claude-0/s/999399459739/scratchpad/pm/p1d/dist-r2
cp -r /home/user/SpinalTap/.claude/worktrees/farba/packages/app/dist $S/pm/p1d/dist-r2
$H timeout 900 node raw.mjs $S/pm/p1d/dist-r2 $S/p1d-r2/out/r6- "$P" 22 zdobienia,prog,mega,m0,rynek > out/r6.log 2>&1
$H timeout 900 node raw.mjs $S/pm/p1d/dist-r2 $S/p1d-r2/out/d6- "$P" 13 zdobienia > out/d6.log 2>&1
$H timeout 900 node raw.mjs $S/pm/wspolne/f2a2439/dist $S/p1d-r2/out/p0- "$P" 22 m0,rynek,kowalska > out/p0.log 2>&1
cd v3
$H timeout 900 node d.mjs > out/d.log 2>&1
$H timeout 900 node f.mjs full high,medium,low 0 1 > out/f-po.log 2>&1
$H timeout 900 node f.mjs full high,medium,low 0 0 main > out/f-przed.log 2>&1
$H timeout 900 node noparam.mjs main > out/n1.log 2>&1
$H timeout 900 node noparam.mjs galaz > out/n2.log 2>&1
echo koniec > ../out/koniec5
