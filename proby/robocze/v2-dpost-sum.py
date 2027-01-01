import json,collections
S='/tmp/claude-0/s/999399459739/scratchpad/'
def L(v):
    try: return {(x['r'],x['seed'],x['s'],x['mode']):x for x in map(json.loads,open(S+'v2-dpost-krag-'+v+'.jsonl'))}
    except FileNotFoundError: return {}
a,b=L('przed'),L('po')
for v,d in(('przed',a),('po',b)):
    for m in('przed','przedbok','za','bok','chodzi','odchodzi'):
        r=[x for k,x in d.items() if k[3]==m and not x.get('brak')]
        D=[o for x in r for o in x['dlugo']]
        print(v,m,len(r),'hits',sum(x['hits'] for x in r),'overlap',sum(x['overlap'] for x in r),'leak',sum(x['leak'] for x in r),'ludzi',sum(x['ludzi'] for x in r),'suma',round(sum(x['suma'] for x in r)),'dwell>20',sum(o['dwell']>20 for o in D),'still>10',sum(o['still']>10 for o in D),'flips>3',sum(o['flips']>3 for o in D),'far',sum(len(x['far']) for x in r),'pojechalo',sum(x['end']=='pojechało' for x in r),'stall>20',sum(x['stall']>20 for x in r))
print('--- po: dlugo')
for k,x in b.items():
    if x.get('brak'): print('brak',k); continue
    y=a.get(k)
    if x['dlugo'] or x['far'] or x['hits'] or (y and y['end']=='pojechało'!=x['end']): print(k[0][:10]+k[0][-5:],*k[1:],x['end'],x['t'],'stall',x['stall'],x['dlugo'],'far',x['far'],'| main',y and (y['end'],y['stall'],[(o['id'],o['dwell'],o['still'],o['flips']) for o in y['dlugo']],[(o['id'],o['s']) for o in y['far']]))
