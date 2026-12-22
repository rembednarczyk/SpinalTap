cd "$(dirname "$0")"
S=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/seki
for m in $1; do f=$S/$m.vrm; [ $m = dzis ] && f=/home/user/SpinalTap/packages/app/public/models/seki.vrm
 nice -n 10 node shot.mjs $f --scale 1.04 --out ../arkusze/$m --sheets ${2:-twarz,noc} > ../$m.log 2>&1; tail -30 ../$m.log | grep -E "BLAD|errors|razem|PAGE" ; done
