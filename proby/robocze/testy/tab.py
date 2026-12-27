import json,glob,os,re,statistics as st,sys
runs=sorted(os.listdir('dl'))
meta={l.split()[0]:l.split() for l in open('runs-art.txt')}
unit={};cpu={};fsum={}
for r in runs:
  for f in glob.glob(f'dl/{r}/unit-times-*/*.json'):
    sh=re.search(r'unit-times-(\d)',f).group(1); d=json.load(open(f)); cpu[(r,sh)]=d.get('cpu','')
    fsum[(r,sh)]=sum(x['ms'] for x in d['files'].values())
    for k,v in d['tests'].items(): unit.setdefault(k,[]).append((v['ms'],v['limitMs'],r,sh))
rows=[]
for k,v in unit.items():
  m=max(x[0]/x[1] for x in v)
  if m>=.5:
    rows.append((m,st.median(x[0] for x in v)/v[0][1],k,v[-1][1],len(v),sum(x[0]/x[1]>.5 for x in v)))
rows.sort(reverse=True)
# e2e
lim={}
def ms(t):
  n=float(re.match(r'[\d.]+',t).group()); return n*(60000 if t.endswith('m') else 1 if t.endswith('ms') else 1000)
e2e={}
for r in runs:
  for f in glob.glob(f'dl/{r}/*.log'):
    for l in open(f,encoding='utf8',errors='replace'):
      l=re.sub(r'\x1b\[[0-9;]*m','',l)
      m=re.search(r'([✓✘])\s+\d+ \[chromium\] › (\S+?):(\d+):\d+ › (.*?)(?: \(retry #(\d)\))? \(([\d.]+(?:ms|s|m))\)',l)
      if m: e2e.setdefault((m[2],m[4]),[]).append((ms(m[6]),m[1],r,m[3],m[5]))
json.dump([[*k,v] for k,v in e2e.items()],open('e2e.json','w'))
jobs=[]
for r in runs:
  for j in json.load(open(f'dl/{r}/jobs.json'))['jobs']:
    if not j.get('completed_at') or not j.get('started_at'): continue
    from datetime import datetime as D
    p=lambda s:D.fromisoformat(s.replace('Z','+00:00'))
    s=(p(j['completed_at'])-p(j['started_at'])).total_seconds()
    L=20 if j['name'].startswith('Unit tests') or j['name'].startswith('Typecheck') else 25 if j['name'].startswith('E2E') else 5
    jobs.append((j['name'].replace('(build, smoke, NPR snapshot, perf budget) ',''),r,j['conclusion'],s,s/60/L))
if __name__=='__main__':
  print('unit',len(rows))
  for m,md,k,L,n,o in rows: print(f'{m:.0%} med {md:.0%} L{L//1000} {o}/{n} {k}')
  print('jobs>75%')
  for j in sorted(jobs,key=lambda x:-x[4]):
    if j[4]>.75: print(j[0],j[1],meta[j[1]][2],j[2],int(j[3]),f'{j[4]:.0%}',cpu.get((j[1],j[0][-2]),''))
