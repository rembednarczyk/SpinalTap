S=/tmp/claude-0/s/999399459739/scratchpad   # rad6-hunt.sh name ; WT
cd $WT; rm -f $S/rad6-hunt-$1.out
for n in v-rad4-hunt5 v-rad4-hunt6 v-rad4-hunt7 v-rad5-hunt; do { cat $S/rad6-pre.ts; sed 's/^import { \(.*\) } from "\(.*\)";/const { \1 } = await import("\2");/' $S/$n.test.ts; echo "export {};"; } > packages/sim/test/zz-hunt.test.ts
OUT=$S/rad6-hunt-$1.out timeout 900 pnpm exec vitest run packages/sim/test/zz-hunt.test.ts > $S/rad6-hunt-$1.log 2>&1; echo "$n rc $?"; done; rm packages/sim/test/zz-hunt.test.ts
