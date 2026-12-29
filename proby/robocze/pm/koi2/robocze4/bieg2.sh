cd /tmp/claude-0/s/999399459739/scratchpad/pm/koi2/robocze4
until grep -q wszystko bieg1.log; do sleep 5; done
bash seria.sh ../dist-kon full,elewacje high k3 rain p63@1340,f4@1341,f4@1334,l80b@1340.5,kl@1336.5,p55@1340.6
film() { for k in 1 2 3 4 5; do [ -f ../$2/171.png ] || /home/user/bin/seki-heavy timeout 900 node film.mjs ../dist-kon $1 ../$2 $3 1331 172 800 450 $4; done; }
film full,elewacje fk-deptak f3 high; echo deptak
film full,elewacje fk-dach f4 high; echo dach
bash seria.sh ../dist-kon full,elewacje high k4 clear p63@780,k10@780,k40@780,l10@800,l80b@800
bash seria.sh ../dist-kon full high k5 clear p63@780,k10@780,l80b@800
bash seria.sh ../dist-kon full high k6 rain p63@1340,p55@1340.6,f4@1341,k10@1320,l10@1338.5
bash seria.sh ../dist-po full high k7 rain p63@1340,p55@1340.6,f4@1341
film full,elewacje fk-low f3 low; echo low
echo wszystko2
