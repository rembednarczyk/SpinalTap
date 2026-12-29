exec(open('/tmp/claude-0/s/999399459739/scratchpad/kur-g2253/a.py').read().split("if __name__")[0])
L={h['id'] for h in reg['houses']}
q,b=g['w66293199'];print('Noworybna 3',b['x'],b['z'],b['use'],b['levels'])
near=sorted((round(q.distance(o)),i,tags.get(i,{}).get('addr:street'),tags.get(i,{}).get('addr:housenumber'),i in L,bool(bb.get('heritage'))) for i,(o,bb) in g.items() if o.distance(q)<45)
print(*near,sep='\n')
print('--addr Olejna/Rybna/Noworybna')
for i,t in tags.items():
    if t.get('addr:street') in('Olejna','Rybna','Noworybna') and i in g: print(i,t['addr:street'],t.get('addr:housenumber'),i in L)
for e in ent:
    if 'oworybn' in e or 'Olejna' in e or 'Rynek 20' in e or 'Rynek 19' in e or 'migr' in e: print('nid:',re.sub(r'\s+',' ',e)[:200])
q,b=g['w232464405'];print('Lub16 oficyna',b['x'],b['z']);
# entries w/ address of the map not listed/kept
