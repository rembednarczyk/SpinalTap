S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/p1d-r2; H=/home/user/bin/seki-heavy
until [ -f v3/out/koniec ]; do sleep 3; done
P="weather=rain&look=full,elewacje"
$H timeout 900 node raw.mjs $S/pm/wspolne/f2a2439/dist $S/p1d-r2/out/p0- "$P" 22 m0,rynek,kowalska > out/p0.log 2>&1
$H timeout 900 node raw.mjs $S/pm/p1d/dist-r2 $S/p1d-r2/out/r4- "$P" 22 kowalska > out/r4b.log 2>&1
echo koniec > out/koniec4
