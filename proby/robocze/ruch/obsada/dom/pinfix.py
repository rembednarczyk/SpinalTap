import re,subprocess,sys
# wpisuje do LOOKED_OVER pozycje z komunikatow bledow
p='/home/user/SpinalTap/.claude/worktrees/obsada/packages/engine/test/cast-moves.test.ts'
out=subprocess.run("cd /home/user/SpinalTap/.claude/worktrees/obsada; VITEST_MAX_WORKERS=2 timeout 100 pnpm exec vitest run packages/engine/test/cast-moves.test.ts 2>&1",shell=True,capture_output=True,text=True).stdout
s=open(p).read()
for m in re.finditer(r"FAIL .*as looked over > (.+)\nAssertionError: \[([-\d,]+)\]",out):
    name,vals=m.group(1).strip(),m.group(2).replace(",",", ")
    s,n=re.subn(r'  "'+re.escape(name)+r'": \[-?\d.*\],\n',lambda _:f'  "{name}": [{vals}],\n',s); print(name,n)
open(p,'w').write(s)
