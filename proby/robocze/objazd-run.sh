# objazd-run.sh <head|base> <out> <test> [ENV=...]
S=/tmp/claude-0/s/999399459739/scratchpad
D=/home/user/SpinalTap/.claude/worktrees/radiowoz; [ $1 = base ] && D=$S/objazd-base
o=$2; t=$3; shift 3
rm -f $S/objazd-$o.txt
cd $D && env "$@" OUT=$S/objazd-$o.txt /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/zz-v2-$t.test.ts > $S/objazd-$o.log 2>&1; echo "$o $?"
