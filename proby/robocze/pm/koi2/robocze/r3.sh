H="/home/user/bin/seki-heavy timeout 900 node zdj.mjs ../dist-po"
$H full,elewacje high ../e6 1280 720 rain l80@1335,l80@1340,l80@1345.3,l10r@1345.3 > e6.log 2>&1
$H full high ../e7 1280 720 rain l80@1340,l10r@1345.3 > e7.log 2>&1
$H full,elewacje low ../e8 1280 720 rain l10r@1345.3 > e8.log 2>&1
echo > r3.koniec
