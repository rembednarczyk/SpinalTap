import json,os
R='/tmp/claude-0/s/999399459739/scratchpad/ruch/seki/'
for w in ['seki','kaito','ume','mei','mori']:
    if not os.path.exists(R+f'obsada-{w}.json'): continue
    d=json.load(open(R+f'obsada-{w}.json'))
    print('==',w)
    for t in dict.fromkeys(k.split('|')[0] for k in d):
        o=[]
        for v in ['dzis','nowe']:
            x=d[t+'|'+v]; r=x['rows']
            med=sorted(b[0] for b in x['kosci'].values())
            worst=max(x['kosci'].items(),key=lambda b:b[1][1])
            o.append(f"{v}: mediana kości {med[len(med)//2]:.0f}°, najgorsza {worst[0]} p90 {worst[1][1]:.0f}°, dłoń najniżej {min(h[1] for q in r for h in q['hands']):.1f} cm, w ubraniu {x['deep']['hand']:.0f}/{x['deep']['fore']:.0f} mm"+(f", nadgarstek z {max(max(q['at']['L_Hand'][2],q['at']['R_Hand'][2]) for q in r):.0f} cm" if t.startswith('cios') else ''))
        print(t,'|',' > '.join(o))
