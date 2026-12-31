import re,glob
src=open('tools/orkiestracja/refresh-board.py').read()
ns={'re':re}
i=src.index('def plain'); exec(src[i:src.index('\n\n\n',i)],ns)
i=src.index('def cells'); exec(src[i:src.index('\n\n\n',i)],ns)
i=src.index('def adr_stages'); exec(src[i:src.index('\n\n\n',i)],ns)
q=set(); 
for l in open('docs/plany/kolejka-adr-22-12.md'):
    m=re.match(r'\| (\d+) \|',l)
    if m: q.add(l.split('|')[3].strip().strip('*').strip())
adr=set()
for p in sorted(glob.glob('docs/adr/0*.md')):
    n=p[9:13]
    for s in ns['adr_stages'](p,set()):
        if s['status']!='done': adr.add(n+' '+s['id'])
print('w ADR, brak w kolejce:',sorted(adr-q)); print('w kolejce, brak w ADR:',sorted(q-adr))
