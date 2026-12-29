import json,sys
d=json.load(open(sys.argv[1])); old=json.load(open(sys.argv[2])) if len(sys.argv)>2 else None
f=lambda x:f"{x*100:6.1f}"
W={'prone':[('leza',60,80),('upad',0,60),('wst8',80,88),('wst',88,172)],'knocked':[('all',0,130)],'twice':[('po2',99,229)],'back':[('leza',75,90),('ogl',45,75),('wst',90,200)],'again':[('all',30,180)],'dead2':[('zab',105,165)]}
for way,seg in W.items():
  print('==',way,[s[0] for s in seg],'low L/R'+(', jump L/R over old' if old else ', jump'),'depth hand/fore')
  for k,r in d.items():
    c,w=k.split(' ')
    if w!=way: continue
    s=c.ljust(14)
    for n,a,b in seg:
      for h in(0,1):
        m=min(range(a,b),key=lambda i:r[i]['low'][h]); s+=f(r[m]['low'][h])+('@%d'%m).ljust(5)
      s+='|'
    def st(q,h): return [sum((x-y)**2 for x,y in zip(q[i]['w'][h],q[i-1]['w'][h]))**.5 for i in range(1,len(q))]
    for h in(0,1):
      a=st(r,h)
      if old: a=[x-y for x,y in zip(a,st(old[k],h))]
      s+=f(max(a))
    dd=[max((x['d'][i] for x in r if x['d'])) for i in range(4)]
    s+=' D'+''.join(map(f,dd))
    if old:
      dd=[max((x['d'][i]-y['d'][i] for x,y in zip(r,old[k]) if x['d'])) for i in range(4)]
      s+=' +'+''.join(map(f,dd))
    print(s)
