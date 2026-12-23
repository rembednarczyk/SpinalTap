"""Światło nadbudów w kadrach szkicu: każdy dom osobno, ta sama miara co we wzorze."""
import json,sys
from pomiar import *
N=['Nawis','Gołębnik','Warsztat','Arkada kl.','Jarzmo','Akwedukt','Kapsuły','Wodociąg','Arkada tar.']
ULICA='gA gB gC gE gF gH gD oczy-kl oczy-wo koi-15 kl-15 wsch-15 zach-15 prog'.split();KAD=ULICA+'dachA dachC gora-w'.split()
W={}
for w in sys.argv[1:] or ['A','B']:
    naj={};print('== wariant',w);suma=[]
    for k in KAD:
        a=np.asarray(Image.open(f'../kadry3/{w}-{k}.png').convert('RGB').resize((1280,720),Image.BOX)).astype(float)
        q=np.asarray(Image.open(f'../kadry3/m{w}-{k}.png').convert('RGB'))[::2,::2];nr=np.round(q[...,0]/25.5).astype(int);nb=q[...,1]>128
        L=a@np.array([.299,.587,.114]);o=[]
        for i,n in enumerate(N):
            m=nr==i+1
            if m.sum()<2500:continue
            r=dom(a,m);o.append(f"{n} {r['udzial']:.1f}% ({r['swieci']} px, {r['skup']:.0f}/{r['skup3']:.0f}% w 1/3, {r['ile']} sk., ściana {r['sciana']:.0f}, św. {r['swiatlo']:.0f})")
            W[f'{w}|{k}|{n}']=r
            if k in ULICA:
                if n not in naj or r['swieci']>naj[n][0]:naj[n]=(r['swieci'],r['udzial'],k,r['skup'],r['skup3'],r['ile'],r['swiatlo'],r['barwy'])
        m=nr>0;r=dom(a,m);suma.append((100*r['swieci']/921600,r['udzial']))
        print(f"{k:8s} nadbudowy świecą {suma[-1][0]:.2f}% kadru, {r['udzial']:.1f}% bryły; niebo {np.median(L[nb]) if nb.any() else 0:.0f} ściana {r['sciana']:.0f}\n     "+'\n     '.join(o))
    print('średnio %% kadru %.2f, %% bryły %.1f'%tuple(np.mean(suma,0)))
    print('najlepszy kadr z chodnika:');[print('  ',n,naj[n]) for n in N if n in naj]
json.dump(W,open('miary.json','w'),ensure_ascii=False,indent=1)
