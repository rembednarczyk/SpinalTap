# run.sh <tree> <mode> <part> [fps]
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/$1
o=$S/v-stopy-w/$2-$1-${3//\//_}.jsonl; rm -f $o
V_OUT=$o V_MODE=$2 V_PART=$3 V_FPS=${4:-30} VITEST_MAX_WORKERS=1 timeout 1500 pnpm exec vitest run packages/engine/test/v-stopy-probe.test.ts > ${o%.jsonl}.log 2>&1; echo "exit $?" >> ${o%.jsonl}.log
