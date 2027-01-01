S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-fbruk2; export VITEST_MAX_WORKERS=2
while kill -0 19412 2>/dev/null; do sleep 3; done
timeout 900 pnpm mutate $S/v-fbruk2-mut.json --out $S/v-fbruk2-mut
