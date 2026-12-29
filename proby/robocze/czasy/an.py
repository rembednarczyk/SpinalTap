import re,glob,json,collections,datetime as dt,statistics as st
T=lambda s:dt.datetime.fromisoformat(s[:19])
runs=['r52514626713','r52493086889','r52466616062','r52511121101','r52502790188','r52516620236']
per=collections.defaultdict(dict); cpuT=collections.defaultdict(list)
for r in runs:
  js={}
  for f in glob.glob(r+'/*/unit-times-*.json'):
    n=int(re.search(r'unit-times-(\d)\.json',f)[1]); js[n]=json.load(open(f))['files']
  for l in sorted(glob.glob(r+'/job*.log')):
    t=open(l,errors='replace').read().splitlines()
    m=[x for x in t if re.search(r'Unit shard \d: \d+ CPU',x)][0]; n=int(re.search(r'shard (\d)',m)[1]); cpu=m.split(',',1)[1].strip()
    s=T(t[0].lstrip('\ufeff')); e=T([x for x in t if x[:2]=='20'][-1]); vs=[x for x in t if 'by recorded times' in x]; 
    v0=T(vs[0]); done=[x for x in t if re.search(r'Test Files ',x)]; v1=T(done[0]) if done else e
    fs=js.get(n,{}); tot=sum(x['ms'] for x in fs.values())/1000
    for p,x in fs.items(): per[p][r]=x['ms']/1000
    est=float(re.search(r'estimated ([\d.]+)',vs[0])[1])
    print(r[1:],n,cpu[:34].ljust(34),'setup',int((v0-s).total_seconds()),'test',int((v1-v0).total_seconds()),'after',int((e-v1).total_seconds()),'files',int(tot),'est',est,'par %.2f'%(tot/max(1,(v1-v0).total_seconds())),'slow %.2f'%(tot/est))
print()
b=[(st.median(d.values()),p,d) for p,d in per.items()]
for m,p,d in sorted(b,key=lambda x:-x[0]):
  if max(d.values())>=120: print('%6.0f'%m,p.replace('packages/',''),' '.join('%4d'%d[r] if r in d else '   -' for r in runs))
json.dump(per,open('per.json','w'))
print(sum(x[0] for x in b),len(b))
