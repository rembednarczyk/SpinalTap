import json,sys
S,K=sys.argv[1:3]; d=json.load(open(K+'/katalog.json')); by={p['id']:p for p in d['pozycje']}; o=[]; pr=[]
for i in ('noga-ploza','pokrywa-ciemienia','stelaz-plecowy'):
    p=by[i]; t=p['trojkaty']; c=p['ciecia'][0]['spodziewane_trojkaty'] if 'ciecia' in p else t['spodziewane_trojkaty']; r=p['roznica_bryly']
    o.append(f"**`{i}`.** {p['opis']}\n"+'\n'.join(f"- {v['numer']} {v['nazwa']}: {v['cecha']}." for v in p['poziomy'].values())+f"\n- Spodziewane trójkąty {'/'.join(map(str,c))}; różnica bryły 1–2: `{r['1-2']['parametr']}` {r['1-2']['mm']} mm, 2–3: `{r['2-3']['parametr']}` {r['2-3']['mm']} mm; z 10 m: {p['widocznosc']['znak_z_10m']}.\n")
    a,b=p['widocznosc']['px_3m'],p['widocznosc']['px_10m']; pr.append(f"`{i}` od {round(a[0]*a[1]*.3,-1):.0f} / {b[0]*b[1]*.3:.0f} px")
f=S+'/brief-katalog-partia1.md'; s=open(f).read()
assert '@KARTY@' in s and '@PROGI@' in s
open(f,'w').write(s.replace('@KARTY@','\n'.join(o).strip()).replace('@PROGI@','; '.join(pr)))
