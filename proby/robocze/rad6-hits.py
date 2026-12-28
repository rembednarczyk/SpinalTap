import json,sys
for f in sys.argv[1:]:
    print('##',f)
    for l in open('/tmp/claude-0/s/999399459739/scratchpad/rad6-%s.out'%f):
        r=json.loads(l)
        print(r['route'],r['s'],r.get('next') or '',r['seed'],r['dens'],'arr',[u['arr'] for u in r['units']],'long',max([u['longest'] for u in r['units']]+[0]),'off',[u['off'] for u in r['units']],[(h['t'],h['stage'][:3],'S%d'%h['S'],'al%s/%s'%(h['al'],h['pathEnd']),h['kJ'],h['who'] if isinstance(h['who'],str) else 'tr%d'%h['who']['r'],'v%s lat%s'%(h['v'],h['lat']),h['at']) for h in r['hits']])
