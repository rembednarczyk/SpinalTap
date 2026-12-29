#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/ruch
S=/tmp/claude-0/s/999399459739/scratchpad/ruch; H=/home/user/bin/seki-heavy
F="node tools/animations/src/porownaj/film/film.ts /root/mixamo $S/klatki2"
while ! grep -q GOTOWE $S/film2b.log; do sleep 3; done
$H timeout 900 $F --out $S/film2.mp4 && $H timeout 900 $F --ark $S/ark2.png --ujecia 0,2,4,6,7,8,10 && echo FILM
cd packages/engine; VITEST_MAX_WORKERS=2 $H timeout 900 pnpm exec vitest run test/finger-pose.test.ts test/finger-model.test.ts test/roll-clips.test.ts test/roll-end.test.ts test/upper-clips.test.ts test/takedown-clips.test.ts test/knockdown.test.ts test/wake-clip.test.ts test/rise-skin.test.ts test/boots-ground.test.ts > $S/testy2.log 2>&1; echo TESTY $?
cd ../..; $H timeout 900 pnpm build > $S/build2.log 2>&1; echo BUILD $?
rm -rf $S/dist-po.new; cp -r packages/app/dist $S/dist-po.new && git rev-parse HEAD > $S/dist-po.new/sha.txt && rm -rf $S/dist-po && mv $S/dist-po.new $S/dist-po && echo DIST
