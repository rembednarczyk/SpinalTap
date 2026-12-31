import json
A='/tmp/claude-0/s/999399459739/scratchpad/radiowoz-zawracanie/'
a={(r['set'],r['name']):r for r in json.load(open(A+'przed.json'))}
b={(r['set'],r['name']):r for r in json.load(open(A+'po.json'))}
print('main dojechal, postoj>8', sorted([(r['most'],k[1]) for k,r in a.items() if r['arr']>=0 and r['most']>8],reverse=True)[:40])
print('po: wysiadka daleko', sorted([(b[k].get('call'),k[1],b[k]['arr'],b[k]['most'],'main',a.get(k,{}).get('arr'),a.get(k,{}).get('most')) for k in b if b[k]['arr']>=0 and (b[k].get('call') or 0)>8],reverse=True))
print('main stoi>20 wciaz', [(k[1],r['end']) for k,r in a.items() if r['most']>20])
