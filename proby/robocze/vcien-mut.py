import json
d=json.load(open('docs/mutacje/adr0142-cieniowanie.json'))
for m in d['mutacje']: print(m['plik'].split('/')[-1],'|',m['nazwa'],'|',m['tekst'][:80].replace('\n',' '))
print(d['testy'])
