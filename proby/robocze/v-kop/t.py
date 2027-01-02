import json,sys
S='/tmp/claude-0/s/999399459739/scratchpad/v-kop/'
for v in sys.argv[1:]:
    L=lambda r:[json.loads(l) for l in open(S+r+'-'+v) if l.strip()]
    for a,b in zip(L('old'),L('new')):
        assert a['n']==b['n'] and a['fps']==b['fps'] and a['V']==b['V']
        print(b['fps'],b['V'],b['n'].ljust(24),*[f"{k}:{a[k]*100:.0f}>{b[k]*100:.0f}" for k in('foot','knee','body','low','shoe','outMin','dyMax','lowBoot')],b['where'])
