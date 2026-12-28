import json
W='/home/user/SpinalTap/.claude/worktrees/malunek/'; J=W+'docs/mutacje/adr0143-p3a3a.json'
raw=open(J).read(); d=json.loads(raw)
Q='packages/engine/src/npr/wall-wear.ts'; SP='packages/engine/src/npr/wall-spots.ts'
T=lambda *n:['packages/engine/test/%s.test.ts'%x for x in n]
new=[]
def add(n,p,a,b,t):
    assert open(W+p).read().count(a)==1,(n,open(W+p).read().count(a)); assert a!=b
    assert all(m['nazwa']!=n for m in d['mutacje']),n
    new.append(dict(nazwa=n,plik=p,tekst=a,zamiana=b,oczekiwanie='pada',testy=t))
ZS=T('wall-spots')
ARG='state, bays, bay, ground, storey, floors, ends, seed0, x0, pane.y * storey, pane.z * storey)'
alts=[('głowa okna ×0.8','pane.z * storey)','0.8 * pane.z * storey)'),('głowa okna ×1.2','pane.z * storey)','1.2 * pane.z * storey)'),
 ('parapet ×0.5','pane.y * storey,','0.5 * pane.y * storey,'),('parapet ×1.5','pane.y * storey,','1.5 * pane.y * storey,'),
 ('początek okna ×0.5','x0,','0.5 * x0,'),('początek okna ×3','x0,','3.0 * x0,'),
 ('ziarno domu zero','seed0,','0.0,'),('bez rury','ends,','0.0,'),('zawsze trzy piętra','floors,','3.0,'),('zawsze jedno piętro','floors,','1.0,'),
 ('jedno przęsło mniej','bays,','bays - 1.0,'),('stan połowy','state,','0.5,')]
for who,pre in [('ubytek','wearSpots(q, ragged, '),('cień cegły','wearSpots(lip, ragged2, ')]:
    for n,a,b in alts:
        assert ARG.count(a)==1,a
        add(f'{who} w ścianie: {n}',Q,pre+ARG,pre+ARG.replace(a,b),ZS)
N=T('wall-net')
add('pas: środek po złej stronie',Q,'vec3(-n.z, 0.0, n.x) * at.x','vec3(n.z, 0.0, -n.x) * at.x',N)
add('pas: piksel miejsca zamiast środka wzdłuż pasa',Q,' - vec3(-n.z, 0.0, n.x) * at.x','',N)
add('pas: piksel miejsca zamiast środka w pionie',Q,' - vec3(0.0, at.y, 0.0)','',N)
add('telefon: ubytek wchodzi w pole sieci',Q,'min(off2 - ${f(W.kept.off)}, open - ${f(W.stucco.keep)})','open - ${f(W.stucco.keep)}',ZS)
add('telefon: ubytek ×0.5 od pola sieci',Q,'min(off2 - ${f(W.kept.off)}, open - ${f(W.stucco.keep)})','min(off2 - ${f(0.5 * W.kept.off)}, open - ${f(W.stucco.keep)})',ZS)
add('telefon: ubytek ×3 od pola sieci',Q,'min(off2 - ${f(W.kept.off)}, open - ${f(W.stucco.keep)})','min(off2 - ${f(3 * W.kept.off)}, open - ${f(W.stucco.keep)})',ZS)
add('cegła zostaje ścianą dla barw nocy',Q,'  wearWall *= 1.0 - off;\n','',ZS)
add('zwykły ubytek nad półką bez granicy',SP,'  return min(d + rag, over + 0.4 * rag);','  return d + rag;',ZS)
for k,v in((0.5,'0.2'),(3,'1.2')): add(f'zwykły ubytek: poszarpanie granicy półki ×{k}',SP,'  return min(d + rag, over + 0.4 * rag);',f'  return min(d + rag, over + {v} * rag);',ZS)
d['mutacje']+=new
nl='\n' if raw.endswith('\n') else ''
import sys
ind=len(raw.split('\n')[1])-len(raw.split('\n')[1].lstrip())
base=json.dumps(json.loads(raw),ensure_ascii=False,indent=ind)+nl
print('format zgodny:',base==raw,'nowych',len(new),'razem',len(d['mutacje']))
open(J,'w').write(json.dumps(d,ensure_ascii=False,indent=ind)+nl)
