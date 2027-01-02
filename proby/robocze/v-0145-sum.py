import json,sys,collections,re
d=json.load(open(sys.argv[1])); b=None
if len(sys.argv)>2: b={(x['who'],x['fps'],x['name']):x for x in json.load(open(sys.argv[2]))}
N=["hips","knL","knR","anL","anR","toL","toR","head","haL","haR","elL","elR"]
g=collections.defaultdict(list)
for x in d: g[(x['who'],x['fps'],re.split(r' (?=-?\d)',x['name'])[0])].append(x)
print('nan',sum(x['nan'] for x in d),len(d))
def w(xs,f): 
    m=max(xs,key=f); return f(m),m['name']
for k,xs in g.items():
    print('\n',k,len(xs))
    for lab,f in [('hips',lambda x:x['go'][0]),('hips jolt',lambda x:x['jo'][0]),('head jolt',lambda x:x['jo'][7]),('knee go',lambda x:max(x['go'][1:3])),('knee jolt',lambda x:max(x['jo'][1:3])),('ankle go',lambda x:max(x['go'][3:5])),('hand jolt',lambda x:max(x['jo'][8:10])),('deep',lambda x:-min(x['low'])),('slide',lambda x:x['slide'])]:
        v,n=w(xs,f); s=''
        if b: 
            bv=w([b[(x['who'],x['fps'],x['name'])] for x in xs],f); o=f(b[(k[0],k[1],n)]); s=f"   main: max {bv[0]:.1f} ({bv[1]}), ten sam {o:.1f}"
        print(f"  {lab:10} {v:6.1f}  {n}{s}")
