#!/bin/bash
D=/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie; W=/home/user/SpinalTap/.claude/worktrees/dobycie; cd $D; H=/home/user/bin/seki-heavy
$H timeout 600 node narz.mjs build $W $D/strona-po
for g in "karabin-stoi karabin-bieg karabin-kuca policjant" "zmiana oczy-karabin przerw-unik" "przerw-drabina"; do $H timeout 850 node narz.mjs shoot $D/strona-po $W film.json $D/kl-po $g; done
python3 zloz2.py; touch film2.ok
./run2.sh pr2.json t4 cios2 drabina-palka
cd $W; VITEST_MAX_WORKERS=2 $H timeout 840 pnpm exec vitest run packages/engine/test/{carry-gear,carry-wiring,loadout,melee-poses,melee-weapons,two-hand-hold,two-hand-motion,weapon-clips,weapon-instant,weapon-mount,weapon-stance,weapon-retry,model-rig}.test.ts tools/map-przelicz/test/tables.test.ts > $D/testy3.log 2>&1
SHA=$(git rev-parse HEAD); $H timeout 850 pnpm --filter ./packages/app exec vite build --outDir $D/dist-po --emptyOutDir > $D/dist.log 2>&1 && echo $SHA > $D/dist-po.sha
