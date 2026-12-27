import json,sys
for l in open(sys.argv[1]):
    d=json.loads(l)
    print(d.get('route'),d.get('at'),d.get('kind'),d.get('dens',''),d.get('seed',''),d.get('left',''),'|',{k:d.get(k) for k in ('t','arrived','passed','stood','where','bodyless','aside','leftStand','midR','mid','hits','J','minGap','hash')} if not d.get('none') else 'NONE', d.get('list') or '')
