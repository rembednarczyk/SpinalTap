# rad3-ab.sh <nazwa>: baza i drzewo autora naraz, po dwa procesy
S=/tmp/claude-0/s/999399459739/scratchpad; N=$1; W=/home/user/SpinalTap/.claude/worktrees/radiowoz2
split -n r/2 -d $S/rad3-$N.in $S/rad3-$N.q; rm -f $S/rad3-$N-base.out $S/rad3-$N-po.out
for D in $S/rad3-base $W; do cp $S/rad2-scene.ts $D/packages/sim/test/zz-rad2-scene.ts; cp $S/rad2-run.test.ts $D/packages/sim/test/zz-rad2-run.test.ts; done
for v in base po; do D=$W; [ $v = base ] && D=$S/rad3-base; for q in 00 01; do ( cd $D; IN=$S/rad3-$N.q$q OUT=$S/rad3-$N-$v.out timeout 1400 pnpm exec vitest run packages/sim/test/zz-rad2-run.test.ts > $S/rad3-$N-$v.log$q 2>&1 ) & done; done; wait
rm -f $W/packages/sim/test/zz-rad2-*.ts
