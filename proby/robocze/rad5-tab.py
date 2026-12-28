import json,sys,statistics as st,collections
S='/tmp/claude-0/s/999399459739/scratchpad/'
K=lambda r:(r['route'],r['s'],r['seed'],r['dens'],r.get('next'),r.get('wreck'))
def load(f): return {K(r):r for r in map(json.loads,open(S+f))}
A=[load(f) for f in sys.argv[1].split(',')]; base={k:v for d in A for k,v in d.items()}
po={k:v for f in sys.argv[2].split(',') for k,v in load(f).items()} if len(sys.argv)>2 else base
ks=[k for k in base if k in po]
def who(h): w=h['who']; return w if isinstance(w,str) else 'ruch'
def row(d,ks,both=None):
  u=[(k,i,x) for k in ks for i,x in enumerate(d[k]['units'])]
  arr=[x['arr'] for _,_,x in u if x['arr']>=0]
  h=collections.defaultdict(list)
  for k in ks:
    for x in d[k]['hits']: h[who(x)].append(x['kJ'])
  return dict(n=len(ks),jedn=len(u),dojazd=len(arr),med=st.median(arr) if arr else None,p60=sum(x['longest']>60 for _,_,x in u),p10=sum(x['longest']>10 for _,_,x in u),off=round(sum(x['off'] for _,_,x in u),1),hits={a:(len(b),max(b)) for a,b in h.items()})
rs=sorted({k[0] for k in ks})
for r in [None]+rs:
  q=[k for k in ks if r is None or k[0]==r]
  print(r,'\n  przed',row(base,q)); 
  if po is not base:
    print('  po   ',row(po,q))
    b=[(base[k]['units'][0]['arr'],po[k]['units'][0]['arr']) for k in q if base[k]['units'] and po[k]['units'] and base[k]['units'][0]['arr']>=0 and po[k]['units'][0]['arr']>=0]
    if b: print('   pary',len(b),'med',st.median(x for x,_ in b),st.median(y for _,y in b),'suma',round(sum(x for x,_ in b)),round(sum(y for _,y in b)),'takie same',sum(base[k].get('h')==po[k].get('h') for k in q))
print('uderzenia:')
for n,d in ([('przed',base)]+([('po',po)] if po is not base else [])):
  for k in ks:
    for h in d[k]['hits']: print(n,k[:4],'t',h['t'],h['stage'],'S',h['S'],'togo',h['togo'],'lat',h['lat'],'v',h['v'],h['kJ'],'kJ',h['who'],h.get('fwd'),h.get('right'))
