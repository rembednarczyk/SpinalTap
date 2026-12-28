import json,os,sys
N={'kurosawa':'Kurosawa','ulica-k':'przechodząca (civilian.vrm)','ulica-h':'przechodząca (mori.vrm)','ulica-g':'przechodzień (ganger.vrm)','ulica-m':'przechodzień (kaito.vrm)','jasna':'przechodząca, jasna kamizelka','seki':'Seki','hana':'Hana','hina':'Hina (dziecko)','nao':'Nao (dziecko)','sachiko':'Sachiko','ume':'Ume','barman':'Barman','salaryman':'Urzędnik','bandyta':'Bandyta','gull-guard':'Strażnik','tomo':'Tomo'}
S={'przod':'przód','tyl':'tył','bok':'bok'};R={'chod':'chód','bieg':'bieg','sprint':'sprint'}
def ile(v,k,u):
    f=f'm1/{v}/{k}/{u}/plamki.json'
    if not os.path.exists(f): return None
    _,n,w=json.load(open(f));p={};b={}
    for t in('skora','spodnie'):
        for kl,l in w.get(t,{}).items():
            for s,x,y in l:
                d=b if y>=308 else p
                d[kl]=max(d.get(kl,0),s)
    return n,p,b
def t(q): return 'brak' if q is None else f'{len(q)} / {max(q.values())} px' if q else '0'
O=[];suma=[0,0,0]
for k in N:
    for r in R:
        for s in S:
            a,d=ile('po',k,f'{r}-{s}'),ile('dzis',k,f'{r}-{s}')
            if not a: continue
            suma[0]+=a[0];suma[1]+=len(a[1]);suma[2]+=1
            O.append(f"| {N[k]} | {R[r]} | {S[s]} | {a[0]} | {len(a[1])} | {max(a[1].values(),default=0)} | {t(d and d[1])} | {t(a[2])} | {t(d and d[2])} |")
print('\n'.join(O));print(suma,file=sys.stderr)
