import json,subprocess,sys
d=json.load(open('docs/mutacje/adr0132-e3f-plaszcz.json'))
want=['SHOWN w dół','OVER_SEAT w górę','kości skóry bez pochylenia światła','fałdy bez głębokości','kości pochylane w każdym obrazie jeszcze raz','szkielet pochylany dwa razy']
for m in d['mutacje']:
    if m['nazwa'] not in want: continue
    s=open(m['plik']).read(); open(m['plik'],'w').write(s.replace(m['tekst'],m['zamiana'],1))
    r=subprocess.run('VITEST_MAX_WORKERS=2 timeout 200 pnpm exec vitest run packages/engine/test/coat-flaps.test.ts packages/engine/test/coat-look.test.ts',shell=True,capture_output=True,text=True); open(m['plik'],'w').write(s)
    print(m['nazwa'],'PADA' if r.returncode else 'przechodzi',flush=True)
