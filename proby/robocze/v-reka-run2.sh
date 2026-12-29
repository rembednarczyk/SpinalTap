S=/tmp/claude-0/s/999399459739/scratchpad
while kill -0 $(cat $S/v-reka-run.pid) 2>/dev/null; do sleep 3; done
bash $S/v-reka-mori.sh
cd $S/v-reka-dowod; export VITEST_MAX_WORKERS=2
/home/user/bin/seki-heavy timeout 400 pnpm dowod packages/engine/test/lying-hands.test.ts --files packages/engine/src/renderer/character-views.ts --base origin/main --out $S/v-reka-d1
/home/user/bin/seki-heavy timeout 400 pnpm dowod packages/engine/test/lying-jump.test.ts --files packages/engine/src/renderer/clips/takedown-clips.ts --base origin/main --out $S/v-reka-d2
echo KONIEC2
