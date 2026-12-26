# szarp.sh <nazwa>: pomiar przy 60 kl./s w wt-exp
D=/tmp/claude-0/s/999399459739/scratchpad/e3f3; cd $D/wt-exp; echo "== $1"
VITEST_MAX_WORKERS=2 SEKI_PLACHTA=$D/mori/${2:-n2}.vrm timeout 280 pnpm exec vitest run --config tools/character-preview/src/poses/vitest.config.ts --disable-console-intercept 2>&1 | grep "razem\|^1 post" | sed 's/30 a 60.*obok/obok/' | cut -c1-200
