import json,sys
for m in json.load(open('docs/mutacje/start-gry.json'))['mutacje']:
    if m['nazwa']==sys.argv[1]:
        s=open(m['plik']).read(); assert s.count(m['tekst'])==1; open(m['plik'],'w').write(s.replace(m['tekst'],m['zamiana']))
