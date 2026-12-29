while ps -eo args | grep -v grep | grep -q 'film.mjs ../dist-po'; do sleep 5; done
H="/home/user/bin/seki-heavy timeout 900 node zdj.mjs ../dist-po"
$H full,elewacje high ../e1 1280 720 rain l10@1335,l10@1345.3,l40@1335,l40@1340,l40@1345.3,l80@1340 > e1.log 2>&1
$H full,elewacje high ../e2 1280 720 clear k10@780,k40@780,dach@780,l10@801,fh@801,l40@801 > e2.log 2>&1
$H full high ../e3 1280 720 rain fr@1340,l10@1340,l10@1345.3,l80@1340,k10@780,l10@801 > e3.log 2>&1
echo gotowe > reszta.koniec
