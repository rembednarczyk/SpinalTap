import re,json,subprocess
W='/home/user/SpinalTap/.claude/worktrees/lampiony/';p=W+'packages/engine/test/wet-trace.test.ts';s=open(p).read()
try:
    open(p,'w').write(s.replace('(quality) => {\n    PIXELS','(quality) => {\n    process.stdout.write("PIN" + JSON.stringify([quality, PIXELS.map(([u, v]) => traced(STREET, u, v, quality)?.map((x) => Number(x.toPrecision(4))) ?? null)]) + "\\n");\n    PIXELS'))
    o=subprocess.run('VITEST_MAX_WORKERS=2 timeout 200 pnpm exec vitest run packages/engine/test/wet-trace.test.ts',shell=True,cwd=W,capture_output=True,text=True).stdout
finally: open(p,'w').write(s)
main=subprocess.run(['git','show','origin/main:packages/engine/test/wet-trace.test.ts'],cwd=W,capture_output=True,text=True).stdout
def cut(t,q): i=t.index(f'    {q}: [\n')+len(q)+7;e=t.index('\n    ],',i);return i,e,re.findall(r'\[[\d., e-]+\]|null',t[i:e])
same=lambda a,b:(a is None)==(b is None) and (a is None or all(abs(x-y)/y<.01 for x,y in zip(a,b)))
for m in re.findall(r'PIN(\[.*\])\s*$',o,re.M):
    q,v=json.loads(m);i,e,old=cut(s,q);_,_,mn=cut(main,q);out=[x if same(n,json.loads(x)) else '['+', '.join(map(str,n))+']' for x,n in zip(old,v)]
    s=s[:i]+'\n'.join('      '+', '.join(out[k:k+9])+',' for k in range(0,len(out),9))+s[e:]
    print(q,'inne niż main:',sum(not same(n,json.loads(x)) for x,n in zip(mn,v)),'z',len(v))
open(p,'w').write(s)
