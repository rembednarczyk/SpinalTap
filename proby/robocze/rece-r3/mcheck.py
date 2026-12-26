import json
m=json.load(open('docs/mutacje/rece-w-ciele.json'))
for x in m['mutacje']:
    n=open(x['plik']).read().count(x['tekst'])
    if n!=1: print(n,x['nazwa'],'|',x['plik'].split('/')[-1],'|',x['tekst'][:120],'=>',x['zamiana'][:120],x.get('testy'), x.get('oczekiwanie'))
print(len(m['mutacje']), set(k for x in m['mutacje'] for k in x))
