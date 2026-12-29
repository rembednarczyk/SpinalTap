import json,subprocess
L={m['nazwa']:m for m in json.load(open('../v-plecak-mut.json'))['mutacje']}
B='packages/engine/src/renderer/backpack.ts'
def bieg(n,cmd,edits):
    st={}
    for m in edits:
        s=open(m['plik']).read(); st.setdefault(m['plik'],s); assert s.count(m['tekst'])==1; open(m['plik'],'w').write(s.replace(m['tekst'],m['zamiana']))
    try:
        r=subprocess.run(cmd,capture_output=True,text=True)
        print(n,'kod',r.returncode,[l[:300] for l in r.stdout.splitlines() if 'Test Files' in l or 'Tests ' in l or 'AssertionError' in l or 'FAIL' in l][:8],flush=True)
    finally:
        for f,s in st.items(): open(f,'w').write(s)
V=['timeout','470','pnpm','exec','vitest']
bieg('obrazek null, wszystkie testy zależne od backpack.ts',V+['related','--run',B],[L['bez obrazka na plecaku']])
