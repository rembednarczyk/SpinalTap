import json,glob,sys,collections
S=collections.Counter();I=collections.Counter();tot=0
for f in glob.glob(sys.argv[1]+'/*.cpuprofile'):
  p=json.load(open(f)); N={n['id']:n for n in p['nodes']}; par={}
  for n in p['nodes']:
    for c in n.get('children',[]): par[c]=n['id']
  hit=collections.Counter()
  for s,d in zip(p['samples'],p['timeDeltas']): hit[s]+=d
  if sum(hit.values())<5e6: continue
  key=lambda n:(n['callFrame']['functionName'] or '(anon)')+' '+'/'.join(n['callFrame']['url'].split('?')[0].split('/')[-3:])+':'+str(n['callFrame']['lineNumber']+1)
  K={i:key(n) for i,n in N.items()}
  for i,h in hit.items():
    if K[i].startswith(('(idle)','(program)')): continue
    tot+=h; S[K[i]]+=h; seen=set(); j=i
    while j: 
      if K[j] not in seen: seen.add(K[j]); I[K[j]]+=h
      j=par.get(j)
n=int(sys.argv[2]) if len(sys.argv)>2 else 25
print('total s',tot/1e6); print('-- self'); [print('%6.1f %4.1f%% %s'%(v/1e6,100*v/tot,k)) for k,v in S.most_common(n)]
print('-- incl'); [print('%6.1f %4.1f%% %s'%(v/1e6,100*v/tot,k)) for k,v in I.most_common(n*3) if 'node_modules' not in k and 'chunks/' not in k][:n*3]
