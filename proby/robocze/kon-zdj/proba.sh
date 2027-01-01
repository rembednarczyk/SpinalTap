S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/seki-gra
timeout 500 pnpm build >/dev/null 2>&1; rm -rf $S/kon-zdj/dist-proba; cp -r packages/app/dist $S/kon-zdj/dist-proba
mkdir -p $S/kon-zdj/hebi; DIST_PO=/root/wzor-seki/wejscie/dist-po DIST_PRZED=$S/kon-zdj/dist-proba OUT=$S/kon-zdj/hebi ZDJECIA_LIB=$PWD/tools/zdjecia/src/game.ts timeout 500 node $S/kon-zdj/kon-sceny.mjs hebi
