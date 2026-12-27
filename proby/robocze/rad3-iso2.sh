S=/tmp/claude-0/s/999399459739/scratchpad; P=packages/sim/src/systems/police-stages.ts
v(){ rm -f $S/rad3-iso-$1.txt; OUT=$S/rad3-iso-$1.txt pnpm exec vitest run packages/sim/test/zz-rad3-iso.test.ts > $S/rad3-iso.log 2>&1; }
v bez
sed -i 's/const call = !hunt \&\& u.aside === 0;/const call = !hunt \&\& u.aside === 0 \&\& most > 2;/' $P; v most; cp $S/rad3-p.cur $P
sed -i 's/const call = !hunt \&\& u.aside === 0;/const call = !hunt;/' $P; v aside; cp $S/rad3-p.cur $P
pnpm exec vitest run packages/sim/test/{police-corner,police-keep-line}.test.ts 2>&1 | grep -E "×|Tests"
