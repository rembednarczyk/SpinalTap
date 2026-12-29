until [ -f reszta.koniec ]; do sleep 3; done
H="/home/user/bin/seki-heavy timeout 900 node zdj.mjs ../dist-po"
$H full,elewacje high ../e4 1280 720 rain l10@1340,l80@1335,l80@1345.3,bruk@1330,bruk@1341 > e4.log 2>&1
$H full,elewacje low ../e5 1280 720 rain l10@1335,l10@1340,l10@1345.3,l40@1340,k10@780,l10@801 > e5.log 2>&1
echo gotowe > reszta2.koniec
