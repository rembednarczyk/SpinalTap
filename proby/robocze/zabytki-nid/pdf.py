import re
L=[l.rstrip() for l in open('pdf/lbl.txt')][3608:4440]
ent=[];cur=None
for l in L:
    s=l.strip()
    if not s or s.startswith('woj. lubelskie') or 'strona' in s.lower() or re.fullmatch(r'[\d ]+',s) or 'NARODOWY INSTYTUT' in s.upper(): continue
    if s.startswith('- '): cur=s[2:];ent.append(cur)
    elif ent: ent[-1]+=' '+s
nums=lambda e:set(re.findall(r'A/?\s?\d+',e))
key=lambda n:re.sub(r'\D','',n)
