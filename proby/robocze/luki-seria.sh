cd /home/user/SpinalTap/.claude/worktrees/luki; S=/tmp/claude-0/s/999399459739/scratchpad; rm -f $S/luki-seria.txt
b(){ /home/user/bin/seki-heavy timeout 600 pnpm build > $S/luki-build-$1.log 2>&1; }
e(){ n=$1; shift; E2E_PORT=4391 /home/user/bin/seki-heavy pnpm e2e --out $S/luki-e2e-$n e2e/npr-perf.spec.ts -g superstructures --retries=0 --output=/dev/shm/luki-e2e-$n "$@" > $S/luki-e2e-$n.out 2>&1; echo "$n kod $?" >> $S/luki-seria.txt; }
m(){ sed -i "$2" $3; git diff --quiet -- $3 && echo "BRAK ZMIANY $1" >> $S/luki-seria.txt; b $1; e $1; git checkout -q -- $3; }
b czysty; e wzor --update-snapshots=all; e czysty
m neon 's/  vec4 l = texture(/  vec3 l = texture(/' packages/engine/src/npr/neon-look.ts
m holo 's/gl_FragColor = vec4(light, min/gl_FragColor = vec3(light, min/' packages/engine/src/renderer/koi-carp/carp-hologram.ts
b koniec; echo koniec >> $S/luki-seria.txt
