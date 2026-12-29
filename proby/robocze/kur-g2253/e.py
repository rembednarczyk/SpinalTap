exec(open('/tmp/claude-0/s/999399459739/scratchpad/kur-g2253/a.py').read().split("if __name__")[0])
L={h['id'] for h in reg['houses']};D={h['id'] for h in reg['doubtful']}
def n(s): return re.sub(r'\s+',' ',s.lower().replace('hugona ','').replace('fryderyka ','').replace('prezydenta gabriela ','').replace('plac ','pl. ').replace('ul. ','')).strip()
heads=[(n(e.split('nr rej')[0]),e) for e in ent]
for i,(q,b) in g.items():
    t=tags.get(i)
    if not isinstance(t,dict) or not t.get('addr:housenumber'): continue
    st=n(t.get('addr:street') or t.get('addr:place') or '')
    if i in L or i in D or b['use'] in('church','civic','historic') or b.get('heritage'): continue
    for no in re.split('[;,]',t['addr:housenumber']):
        for h,e in heads:
            if re.search(re.escape(st)+r' '+re.escape(no.lower().strip())+r'(?![\da-z])',h): print(i,st,no,b['use'],round(q.area),'|',re.sub(r'\s+',' ',e)[:150])
print('kept-by-use/heritage & in register sample ok')
for e in ent:
    if 'oworybn' in e or 'Rynek 20' in e or 'migr' in e: print('nid:',re.sub(r'\s+',' ',e)[:160])
names=[(i,g[i][1].get('name')) for i in L if g[i][1].get('name')];print('named listed',names)
