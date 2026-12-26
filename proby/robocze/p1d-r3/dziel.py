import json,sys
S='/tmp/claude-0/s/999399459739/scratchpad/p1d-r3/mut/'; a=int(sys.argv[1]); prev=sys.argv[2].split(',')
d=json.load(open('docs/mutacje/adr0143-p1d-farba.json')); m=d['mutacje']
k=lambda x:(x['plik'],x['tekst'],x['zamiana'])
done={k(x) for i in prev for x in json.load(open(f'{S}{i}.json'))['mutacje']}
left=[x for x in m if k(x) not in done or x['nazwa'].startswith(('linia w czerni','zacieki '))]
left.sort(key=lambda x:(not x['plik'].endswith(('wall-paint.ts','toon-city.ts','water-mask.ts','toon-shader.ts','toon-material.ts','figure-models.ts','paint-look.ts'))))
parts=[left[i:i+27] for i in range(0,len(left),27)]
for i,p in enumerate(parts): json.dump({**d,'opis':f'paczka {i+a}','testy':sorted({t for x in p for t in x['testy']}),'mutacje':p},open(f'{S}p{i+a}.json','w'),ensure_ascii=False)
print(len(left),'ostatnia p',len(parts)+a-1)
