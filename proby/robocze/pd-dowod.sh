cd /home/user/SpinalTap/.claude/worktrees/postacie-drobne
R=packages/engine/src/renderer; T=packages/engine/test; O=/tmp/claude-0/s/999399459739/scratchpad/pd-dowod
d(){ n=$1; shift; echo "== $n"; pnpm -s dowod "$@" --base origin/main --out $O-$n 2>&1 | tail -4; }
d g2014 $T/garment-assets.test.ts --files $R/garment-cover.ts
d g2012 $T/garment-assets.test.ts --files $R/garment-assets.ts
d g2034 $T/hats-in-view.test.ts --files $R/model-dress.ts $R/hat-shell.ts $R/model-accessories.ts $R/character-models.ts $R/character-views.ts $R/garment-dress.ts
d g2033 $T/hats-in-view.test.ts --files $R/character-models.ts $R/character-views.ts $R/garment-dress.ts
d g2032 $T/phone-hold.test.ts --files $R/activity-props.ts $R/character-activities.ts $R/finger-pose.ts
echo KONIEC
