S=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad; cd $S/v4-p3b2; mkdir -p r3 r4 z-main z-r4
H=/home/user/bin/seki-heavy
$H timeout 900 node v4-kadry.mjs $S/pm/p3b2/dist-r4 r4 'weather=clear&look=full,elewacje' 22 kadry.json n140,n141,n142,okno0,okno1,gora
$H timeout 900 node v4-kadry.mjs $S/pm/p3b2/dist-po r3 'weather=clear&look=full,elewacje' 22 kadry.json n140,n141,n142,gora
$H timeout 900 node v4-kadry.mjs $S/pm/wspolne/f2a2439/dist z-main 'weather=clear' 22 kadry.json zz1,zz2,zz3
$H timeout 900 node v4-kadry.mjs $S/pm/p3b2/dist-r4 z-r4 'weather=clear' 22 kadry.json zz1,zz2,zz3
echo KONIEC
