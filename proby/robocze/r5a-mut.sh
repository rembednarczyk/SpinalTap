C=packages/engine/src/renderer/clips/cut-blow.ts; T=packages/engine/src/renderer/clips/crouch-tread.ts
run() { echo "== $1"; cp $2 /tmp/r5a-bak.ts; python3 -I - "$2" "$3" "$4" <<'P'
import sys
p,a,b=sys.argv[1:]; s=open(p).read(); assert s.count(a)==1,a; open(p,'w').write(s.replace(a,b))
P
timeout 280 pnpm exec vitest run packages/engine/test/crouch-into.test.ts ${5:-} --reporter=verbose 2>&1 | grep -E "✓|×|AssertionError|^(0|45) [0-2] |Tests" | cut -c1-170; cp /tmp/r5a-bak.ts $2; }
run stara-miara $C 'pose.tips > 0 ? Math.min(1, tipsOf(rig).w / pose.tips) ** 2 : 1' 'tipsOf(rig).w ** 2'
run bez-udzialu $C 'pose.tips > 0 ? Math.min(1, tipsOf(rig).w / pose.tips) ** 2 : 1' 'pose.tips > 0 ? tipsOf(rig).w ** 2 : 1'
run bez-strony $T 'low) : kneeBends(rig, side).way;' 'low) : undefined;'
