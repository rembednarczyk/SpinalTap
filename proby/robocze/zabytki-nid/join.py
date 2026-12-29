import sys;sys.path.insert(0,'.')
from match import *
from pdf import ent,key
own2=json.load(open('own.json'))
by={}
for e in ent:
    for n in re.findall(r'nr rej\.?:? *([^:]*)',e):
        for k in re.findall(r'(?:A/?\s?|(?<![\d./]))(\d{2,4})(?=[/( ]| z)',n):
            by.setdefault(k,[]).append(e)
def pdfs(doc): 
    ks=[re.match(r'A/?(\d+)',d.strip()) for d in doc.split(';')]
    return [e for k in ks if k for e in by.get(k[1],[])]
if __name__=='__main__':
    print('=== SURE')
    for r,h,how,e in sorted(sure,key=lambda t:t[0]['addr']):
        p=pdfs(e[0][1]); print(r['id'],'|',r['addr'] or '-','|',e[0][1][:14],'|',' ## '.join(x.split('nr rej')[0][:75] for x in p[:4]))
    print('=== DOUBT')
    for r,h,how,e in sorted(doubt,key=lambda t:t[0]['addr']):
        o=[(a['INSPIREID'].split('06_')[1],a['LEGALFOUNDATIONDOCUMENT'].split(' z')[0],a['SITENAME']) for a in own2.get(r['id'],[]) if '_BK.' in a['INSPIREID']]
        p=[x for a in own2.get(r['id'],[]) if '_BK.' in a['INSPIREID'] for x in pdfs(a['LEGALFOUNDATIONDOCUMENT'])]
        print(how,r['id'],r['use'],r['area'],'(%d,%d)'%(r['x'],r['z']),'|',r['addr'] or '-','|',h[0],h[1],h[3],'| own:',o if r['id'] in own2 else '?','|',' ## '.join(x.split('nr rej')[0][:75] for x in p[:3]))
