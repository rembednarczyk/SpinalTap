D=/tmp/claude-0/s/999399459739/scratchpad/v-p1d1-r2; cd $D
/home/user/bin/seki-heavy timeout 900 node low.mjs main,pelny,bezfarby,bezmalunku > out/low1.log 2>&1
cd /home/user/SpinalTap/.claude/worktrees/farba
for k in 0 1; do VITEST_MAX_WORKERS=2 node tools/dowod/src/mutate.ts $D/mut-$k.json --out $D/mut-out$k > $D/mut-$k.log 2>&1; done
cd $D; /home/user/bin/seki-heavy timeout 900 node low.mjs bezmalunku,bezfarby,pelny,main > out/low2.log 2>&1
echo ok > out/koniec2
