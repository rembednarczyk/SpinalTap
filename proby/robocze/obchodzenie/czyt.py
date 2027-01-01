import json,sys
for w in sys.argv[1:]:
    d=json.load(open(f'/tmp/claude-0/s/999399459739/scratchpad/obchodzenie/jam-{w}/obch-jam.json'))
    for o in d['o']: print(w,'z',o['seed'],o['kroki'],o['straznicy'],o['krok'],'nad16',o['nad16'],'cpu',o['cpuSuma'],'suma',o['suma'])
    print('  ',open(f'/tmp/claude-0/s/999399459739/scratchpad/obchodzenie/jam-{w}/up').read().strip()[-40:])
