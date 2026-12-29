import json,subprocess
L={m['nazwa']:m for m in json.load(open('../v-plecak-mut.json'))['mutacje']}
m=L['bez obrazka na plecaku']
s=open(m['plik']).read();open(m['plik'],'w').write(s.replace(m['tekst'],m['zamiana']))
try:
    subprocess.run('timeout 1500 pnpm exec vitest related --run packages/engine/src/renderer/backpack.ts > ../v-plecak-related.log 2>&1',shell=True)
finally: open(m['plik'],'w').write(s)
