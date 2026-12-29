S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2; cd $S/v2-p3a3w
timeout 900 pnpm mutate $S/v2-p3a3w-mut2.json --out $S/v2-p3a3w-mut2
