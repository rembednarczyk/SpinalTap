# nowe wzgledem dzis: skupisko danego rodzaju bez odpowiednika w tej samej klatce dzis w promieniu R (rozmiar*0.5)
import json,glob,os
N='kurosawa ulica-k jasna ulica-h ulica-g ulica-m seki hana hina nao barman salaryman bandyta gull-guard tomo'.split()
out={}
for k in N:
  for u in [r+'-'+s for r in('chod','bieg','sprint') for s in('przod','tyl','bok')]:
    a,b=[f'w/{v}.{k}.{u}.json' for v in('po','dzis')]
    if not(os.path.exists(a) and os.path.exists(b)): continue
    A,B=json.load(open(a)),json.load(open(b));line=[]
    for t in('skora','skryta','dziura','dol_w_gorze','gora_w_dole','jasne'):
        h=[]
        for n,(x,y) in enumerate(zip(A,B)):
            for s,X,Y in x[t]:
                if not any(abs(X-X2)<=14 and abs(Y-Y2)<=14 and s2>=s*.5 for s2,X2,Y2 in y[t]): h.append((s,n,X,Y))
        if h:
            h.sort(reverse=True);kl=len({q[1] for q in h});line.append(f"{t} {kl}kl {h[:3]}");out[f'{k}/{u}/{t}']=h
    print(k,u,' | '.join(line) or 'czysto')
json.dump(out,open('nowe.json','w'))
