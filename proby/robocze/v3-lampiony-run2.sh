cd /tmp/claude-0/s/999399459739/scratchpad/v3-lampiony-wt
T=packages/engine/test; N=packages/engine/src
until [ -f /tmp/claude-0/s/999399459739/scratchpad/v3-lampiony-run.done ]; do sleep 2; done
/home/user/bin/seki-heavy timeout 600 pnpm dowod $T/wet-beyond.test.ts $T/wet-trace.test.ts --files $N/npr/wet-mirror.ts --base origin/main --out /tmp/claude-0/s/999399459739/scratchpad/v3-lampiony-d4 > /tmp/claude-0/s/999399459739/scratchpad/v3-lampiony-d4.log 2>&1
echo done > /tmp/claude-0/s/999399459739/scratchpad/v3-lampiony-run2.done
