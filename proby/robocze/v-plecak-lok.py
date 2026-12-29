import json,subprocess,os
L=json.load(open('../v-plecak-mut.json'))['mutacje']
for m in L:
    if m['nazwa'] not in("bez obrazka na plecaku","kolory dalszych wersji z pierwszego rzędu","dziecko z puli bez legginsów, krój dorosłego","wypiek bez mniejszych kopii"): continue
    s=open(m['plik']).read(); assert s.count(m['tekst'])==1
    open(m['plik'],'w').write(s.replace(m['tekst'],m['zamiana']))
    try:
        r=subprocess.run(['timeout','200','pnpm','exec','vitest','run',*m['testy']],capture_output=True,text=True)
        print(m['nazwa'],'kod',r.returncode,[l for l in r.stdout.splitlines() if 'Tests ' in l or 'AssertionError' in l][:3],flush=True)
    finally: open(m['plik'],'w').write(s)
