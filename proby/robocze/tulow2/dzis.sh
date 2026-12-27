K=/tmp/claude-0/s/999399459739/scratchpad/tulow2; WT=$1; V=$2; shift 2
while [ $# -gt 0 ]; do /home/user/bin/seki-heavy timeout 900 node $K/film.ts $WT $V $1 $2; shift 2; done
