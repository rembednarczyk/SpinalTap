M=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad
cd /home/user/SpinalTap/.claude/worktrees/kucanie
sed 's/expect(/expect.soft(/' packages/engine/test/crouch-start.test.ts > packages/engine/test/r2-soft.test.ts
timeout 230 pnpm exec vitest run --root . packages/engine/test/r2-soft.test.ts > $M/soft.log 2>&1
python3 -I - <<P
import re,collections
t=open("$M/soft.log").read()
t=re.sub("\x1b\[[0-9;]*m","",t)
g=collections.defaultdict(list); cur=None
for l in t.split("\n"):
  m=re.search(r"FAIL.*> (Seki|a guard) > (\d+) frames a second: (\w+ \w+)",l)
  if m: cur=m.groups()
  m=re.search(r"AssertionError: (.*): expected (\S+) to be (\w+) than (\S+)",l)
  if m: g[cur+(m[3],m[4])].append((float(m[2]),m[1]))
for k,v in g.items(): print(k,len(v),(max if k[3]=="less" else min)(v))
P
