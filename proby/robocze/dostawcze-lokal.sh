export ZDJECIA_LIB=/home/user/SpinalTap/.claude/worktrees/dostawcze/tools/zdjecia/src/game.ts OUT=/tmp/claude-0/s/999399459739/scratchpad/dostawcze-zdj2 DIST_PO=/home/user/SpinalTap/.claude/worktrees/dostawcze/packages/app/dist DIST_PRZED=/tmp/claude-0/s/999399459739/scratchpad/dostawcze-przed/packages/app/dist
mkdir -p $OUT
cd /tmp/claude-0/s/999399459739/scratchpad/dostawcze-przed && timeout 800 /home/user/bin/seki-heavy pnpm build > /tmp/claude-0/s/999399459739/scratchpad/dostawcze-build-przed.log 2>&1; echo build przed $?
cd /home/user/SpinalTap/.claude/worktrees/dostawcze && timeout 800 /home/user/bin/seki-heavy pnpm build > /tmp/claude-0/s/999399459739/scratchpad/dostawcze-build-po.log 2>&1; echo build po $?
for n in krakowskie archidiakonska; do timeout 1000 /home/user/bin/seki-heavy node /tmp/claude-0/s/999399459739/scratchpad/dostawcze-zdj-$n.mjs; echo zdj $n $?; done
echo KONIEC
