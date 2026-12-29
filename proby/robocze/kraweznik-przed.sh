S=/tmp/claude-0/s/999399459739/scratchpad; export KW=${2:-$S/kraweznik-base}; E=$1
$S/kraweznik-bieg.sh $E krawez 941,957,911,912,913,921
$S/kraweznik-bieg.sh $E zwykle 941,957,1301
$S/kraweznik-bieg.sh $E cicha 941,957,911,912
cd $KW; VITEST_MAX_WORKERS=2 V_OUT=$S/kraweznik-$E-lacz.txt /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/kraweznik-lacz.test.ts > $S/kraweznik-$E-lacz.log 2>&1
$S/kraweznik-bieg.sh $E-n krawez 1301,1302,1303,1304,1305,1306
echo KONIEC
