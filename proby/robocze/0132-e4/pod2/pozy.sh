# pozy.sh <plik.vrm> <wyjscie.json>
cd /home/user/SpinalTap/.claude/worktrees/mori-cialo
SEKI_POZY_PLACHTA=1 SEKI_POZY="$1" SEKI_POZY_OUT="$2" VITEST_MAX_WORKERS=2 timeout 300 pnpm exec vitest run --config tools/character-preview/src/poses/vitest.config.ts 2>&1 | tail -6
