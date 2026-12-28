import json,os
for w in ('po','przed'):
    p='/tmp/claude-0/s/999399459739/scratchpad/v-okna-r2-nav-%s.json'%w
    if not os.path.exists(p): print(w,'brak'); continue
    d=json.load(open(p))
    for k,v in d.items():
        print('##',w,k)
        for t,x in v.items():
            print('  ',t,x['osiagalne'],'/',x['razem'],'klaw',x.get('osiagalnych'),'/',x.get('klawiszy'),'brak',x['brak'][:6],'wej',x.get('wejscia'),'zakl',x['zZakladek'])
