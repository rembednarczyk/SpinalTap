O=/tmp/claude-0/s/999399459739/scratchpad/plaszcz-dom; cd /home/user/SpinalTap/.claude/worktrees/plaszcz
for i in 1 2 3; do for f in kuro ume b/mori-po; do echo "== $f seria $i load $(cut -d' ' -f1 /proc/loadavg)"; SEKI_PLACHTA=$O/$f.vrm timeout 100 pnpm exec vitest run --config tools/character-preview/src/poses/vitest.config.ts --disable-console-intercept --testNamePattern "measures a sheet" 2>&1 | grep -E "^(stanie|chod|bieg|zwrot|siad|kucanie|przyj|1 postaci)"; done; done
echo KONIEC
