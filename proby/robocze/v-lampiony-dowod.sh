cd /tmp/claude-0/s/999399459739/scratchpad/v-lampiony-wt
E=packages/engine
d() { n=$1; shift; /home/user/bin/seki-heavy timeout 800 pnpm dowod "$@" --base 5498762c2 --out /tmp/claude-0/s/999399459739/scratchpad/v-lampiony-dowod-$n > /tmp/claude-0/s/999399459739/scratchpad/v-lampiony-dowod-$n.log 2>&1; echo "$n rc=$?" >> /tmp/claude-0/s/999399459739/scratchpad/v-lampiony-dowod.done; }
d g2152 $E/test/wet-trace.test.ts $E/test/wet-beyond.test.ts --files $E/src/npr/wet-mirror.ts $E/src/npr/wet-beyond.ts
d g2223 $E/test/lantern-lines.test.ts --files $E/src/renderer/mapcity/lantern-lines.ts
d g2214 $E/test/lantern-lines.test.ts --files $E/src/renderer/mapcity/canyon-plan.ts
d dzien $E/test/lantern-light.test.ts $E/test/lantern-look.test.ts --files $E/src/renderer/mapcity/lantern-shader.ts
