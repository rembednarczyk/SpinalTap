# v3-rad.sh <head|base> <in> <out>
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v3-rad-$1; rm -f $3
IN=$2 OUT=$3 TR=$TR /home/user/bin/seki-heavy timeout 890 pnpm exec vitest run packages/sim/test/zz-v3-run.test.ts > $3.log 2>&1; echo "$1 $2 rc $?"
