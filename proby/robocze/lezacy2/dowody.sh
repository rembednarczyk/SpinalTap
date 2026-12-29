export VITEST_MAX_WORKERS=2
R=packages/engine/src/renderer
pnpm dowod packages/engine/test/lying-jump.test.ts --files $R/clips/knockdown-clips.ts $R/clips/lay-frame.ts $R/clips/takedown-clips.ts $R/body-views.ts $R/knockout-pose.ts $R/grab-clip.ts --base origin/main --out /tmp/claude-0/s/999399459739/scratchpad/lezacy2/dowod-2237
echo "== 2238"
pnpm dowod packages/engine/test/leg-skin.test.ts --files $R/skin-under.ts $R/upper-fit.ts --base origin/main --out /tmp/claude-0/s/999399459739/scratchpad/lezacy2/dowod-2238
echo "== 2020"
pnpm dowod packages/engine/test/cloth-dent.test.ts packages/engine/test/cloth-room.test.ts packages/engine/test/upper-fit.test.ts --files packages/engine/src/npr/cloth-dent.ts $R/cloth-room.ts $R/upper-rig.ts $R/upper-fit.ts $R/skin-under.ts --base origin/main --out /tmp/claude-0/s/999399459739/scratchpad/lezacy2/dowod-2020
echo KONIEC
