import json,re,statistics as st
exec(open('tab.py').read().split("if __name__")[0])
W='/home/user/SpinalTap/.claude/worktrees/testy/'
def e2elim(f,line):
  src=open(W+f).read().split('\n'); 
  T=re.search(r'const TIMEOUT = ([\d_]+)','\n'.join(src))
  for l in src[line-1:line+6]:
    m=re.search(r'test\.setTimeout\(([\d_]+|TIMEOUT)\)',l)
    if m: return int((T[1] if m[1]=='TIMEOUT' else m[1]).replace('_',''))/1000
  if f.endswith('ui-scale.spec.ts'): return 300
  if f.endswith('dialogue-fit.spec.ts'): return 240
  return 90
def own(k):
  f=k.split(' > ')[0]
  try: s=open(W+f).read()
  except: return ''
  m=re.findall(r'\}, ([\d_]{5,})\)|timeout: ([\d_]{5,})',s)
  return ', '.join(sorted({a or b for a,b in m}))
o=['# Testy i zadania blisko limitu, z 14 ostatnich przebiegów CI z czasami (27.12, 10:11-22:14 UTC)','','Źródło: artefakty unit-times-* i dzienniki zadań E2E. „maks” i „mediana” to % limitu; limit jednostkowy 20 s (domyślny, reporter innego nie zapisuje; „własny limit w pliku” pokazuje, gdzie test ma swój).','',f'## Testy jednostkowe, które choć raz przekroczyły 50% z 20 s: {len(rows)}','','| maks | mediana | przebiegi >50% | test | własny limit w pliku |','|---|---|---|---|---|']
for m,md,k,L,n,ov in rows: o.append(f'| {m:.0%} | {md:.0%} | {ov}/{n} | {k.replace("|","/")} | {own(k)} |')
o+=['','## Testy E2E ponad 50% swojego limitu','','| maks | mediana | limit s | test |','|---|---|---|---|']
E=[]
for (f,t),v in e2e.items():
  L=e2elim(f,int(v[-1][3])); ok=[x[0]/1000 for x in v]
  if max(ok)/L>.5: E.append((max(ok)/L,st.median(ok)/L,L,f,t,int(v[-1][3])))
E.sort(reverse=True)
for a,b,L,f,t,l in E: o.append(f'| {a:.0%} | {b:.0%} | {L:.0f} | {f}:{l} {t} |')
o+=['','## Zadania ponad 75% swojego limitu','','| % | s | zadanie | przebieg | procesor |','|---|---|---|---|---|']
for j in sorted(jobs,key=lambda x:-x[4]):
  if j[4]>.75: o.append(f'| {j[4]:.0%} | {j[3]:.0f} | {j[0]} | {j[1]} {meta[j[1]][2]} | {cpu.get((j[1],j[0][-2]),"")} |')
open('tabela.md','w').write('\n'.join(o)+'\n')
for a in E: print(f'{a[0]:.0%} {a[1]:.0%} {a[2]:.0f} {a[3]}:{a[5]}')
