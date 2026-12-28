import json,subprocess
S='/tmp/claude-0/s/999399459739/scratchpad/'
base=json.loads(subprocess.check_output(['git','show','35efd26a5:docs/mutacje/adr0143-p3a3a.json'])); cur=base['mutacje']
gen=json.load(open(S+'p3a3a-fz-gen.json'))['mutacje']
C={m['nazwa']:m for m in cur}; G={m['nazwa'] for m in gen}
key=lambda m:(m['plik'],m['tekst'],m['zamiana'],m['oczekiwanie'])
out=[];zm=[]
extra=json.load(open(S+'p3a3a-fz-extra.json'))
drop=set(extra['usun'])
for m in gen:
    if m['nazwa'] in drop: continue
    if m['nazwa'] in extra['rowne']: m['oczekiwanie']='przechodzi'
    c=C.get(m['nazwa'])
    if c and key(c)==key(m): out.append(c)
    else: out.append(m); zm.append(m)
for m in cur:
    if m['nazwa'] in G: continue
    if m['nazwa']=='wzór zużycia bez mipmap': m=dict(m,plik='packages/engine/src/npr/wall-wear-pattern.ts')
    k=open(m['plik']).read().count(m['tekst'])
    if k==1: out.append(m); (zm.append(m) if m['nazwa'].startswith('wzór zużycia') else 0)
    else: print('wypada:',m['nazwa'],k)
for m in out:
    assert open(m['plik']).read().count(m['tekst'])==1,m['nazwa']
t='packages/engine/test/wall-spots.test.ts'
if t not in base['testy']: base['testy'].append(t)
base['mutacje']=out
json.dump(base,open('docs/mutacje/adr0143-p3a3a.json','w'),ensure_ascii=False,indent=1); open('docs/mutacje/adr0143-p3a3a.json','a').write('\n')
json.dump(dict(base,mutacje=zm),open(S+'p3a3a-fz-zmienione.json','w'),ensure_ascii=False,indent=1)
print(len(out),len(zm))
