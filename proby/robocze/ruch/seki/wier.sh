#!/bin/bash
# wier.sh: zapisuje tabelę wierności z pomiaru + 2 stopnie, potem puszcza test
cd /home/user/SpinalTap/.claude/worktrees/ruch; T=tools/animations/test
echo '{}' > $T/wiernosc.json
sed 's#  const over = TAKES#  (await import("node:fs" as string)).writeFileSync("tools/animations/test/wiernosc.json", "{\\n" + Object.entries(got).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v.map((x) => Math.ceil(x * 10 + 20) / 10))}`).join(",\\n") + "\\n}\\n");\n&#' $T/wiernosc.test.ts > $T/wiernosc-zapis.test.ts
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 300 pnpm exec vitest run $T/wiernosc-zapis.test.ts > /tmp/w1.log 2>&1; rm $T/wiernosc-zapis.test.ts; cut -c1-200 $T/wiernosc.json
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 300 pnpm exec vitest run $T/wiernosc.test.ts 2>&1 | grep -E "✓|passed|FAIL|Error|Duration" | cut -c1-200
