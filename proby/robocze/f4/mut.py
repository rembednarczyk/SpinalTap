import json,subprocess,sys
d=json.load(open(sys.argv[1]))
for x in d['mutacje']:
    s=open(x['plik']).read()
    try:
        open(x['plik'],'w').write(s.replace(x['tekst'],x['zamiana']))
        r=subprocess.run(['npx','vitest','run',*d['testy'],'--maxWorkers=2'],capture_output=True,text=True)
    finally: open(x['plik'],'w').write(s)
    print(x['nazwa'],'PADA' if r.returncode else 'PRZECHODZI',[l.strip()[:110] for l in r.stdout.splitlines() if 'FAIL' in l][:3],flush=True)
