cd /home/user/SpinalTap/.claude/worktrees/przewrot
sed 's/expect(up, `\(.*\)`).toBeLess.*/LOG(`${who} ${drop.name} ${fps} up ${up.toFixed(3)} low ${low.toFixed(3)} far ${far.toFixed(3)}`);/; s/^import { afterAll/\/\/ @ts-expect-error node\nimport { appendFileSync } from "node:fs";\nconst LOG=(s:string)=>appendFileSync((globalThis as any).process.env.OUTP,s+"\\n");\n&/; /expect(\(far\|low\)/d' packages/engine/test/roll-landing.test.ts > packages/engine/test/zz-rl.test.ts
rm -f $1; OUTP=$1 VITEST_MAX_WORKERS=2 timeout 100 pnpm exec vitest run packages/engine/test/zz-rl.test.ts -t "slowed a step" > $1.log 2>&1
cat $1; rm packages/engine/test/zz-rl.test.ts
