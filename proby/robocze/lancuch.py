import re,os,sys,collections
root=sys.argv[1]; base=sys.argv[2]
def res(f,s):
    if s.startswith('.'):
        p=os.path.normpath(os.path.join(os.path.dirname(f),s))
        for c in (p,p+'.ts',p+'.tsx',re.sub(r'\.js$','.ts',p),p+'/index.ts'):
            if os.path.isfile(c): return c
    m=re.match(r'@seki/([a-z-]+)(?:/(.*))?$',s)
    if m:
        d=f'{root}/packages/{m[1]}/'
        for c in (d+'src/index.ts',) if not m[2] else (d+'src/'+m[2]+'.ts',d+m[2]+'.ts',d+m[2]):
            if os.path.isfile(c): return c
start=f'{root}/{base}'; prev={start:None}; q=collections.deque([start]); hits=[]
while q:
    f=q.popleft(); t=open(f,encoding='utf8').read()
    for m in re.finditer(r'(?:^|\n)\s*(import|export)\s+(?!type\b)([^;\'"]*?from\s*)?[\'"]([^\'"]+)[\'"]',t):
        names=m[2] or ''
        b=re.search(r'\{([^}]*)\}',names)
        if b and all(x.strip().startswith('type ') for x in b[1].split(',') if x.strip()): continue
        r=res(f,m[3])
        if r and r not in prev:
            prev[r]=f; q.append(r)
            if r.endswith('engine/src/babylon.ts'): hits.append(r)
print(len(prev))
for h in hits:
    c=h
    while c: print(os.path.relpath(c,root)); c=prev[c]
