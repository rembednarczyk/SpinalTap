import json,sys
J=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/pm/upadki/'+sys.argv[1]+'.json'))
for k,v in J.items():
    print(f"{k[5:]:20s} {v['way']:10s}",' || '.join(f"+{t}: {u['nad']*100:.0f} {u['w'].replace('Skirt','')} / {u['obok']*100:.0f} {u['wo'].replace('Skirt','')} / {u['glab']*100:.0f} ({u['ile']})" for t,u in v['ub'].items() if t in('0.25','0.50','2.00')))
