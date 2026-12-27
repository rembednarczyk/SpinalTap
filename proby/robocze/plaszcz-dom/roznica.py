import json,struct,sys,hashlib
def rd(p):
    b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; return json.loads(b[20:20+n]), b[20+n+8:]
a,ab=rd(sys.argv[1]); b,bb=rd(sys.argv[2])
def d(x,y,p=''):
    if type(x)!=type(y): print(p,'typ',x,y); return
    if isinstance(x,dict):
        for k in sorted(set(x)|set(y)):
            if k not in x or k not in y: print(p+'/'+k,'brak w',1 if k not in x else 2, str(x.get(k,y.get(k)))[:200])
            else: d(x[k],y[k],p+'/'+k)
    elif isinstance(x,list):
        if len(x)!=len(y): print(p,'dl',len(x),len(y)); return
        for i,(u,v) in enumerate(zip(x,y)): d(u,v,f'{p}/{i}')
    elif x!=y: print(p,x,y)
d(a,b); print('bin',len(ab),len(bb),ab==bb, sum(u!=v for u,v in zip(ab,bb)))
