import json,math,sys
J=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/pm/upadki/'+sys.argv[1]))
for k in sys.argv[2:]:
    print(k)
    for j in J['stawy'][k]:
        d=[(a-b)/(math.dist(j['t'],j['h']) or 1) for a,b in zip(j['t'],j['h'])]
        sw=math.degrees(math.acos(max(-1,min(1,sum(a*b for a,b in zip(d,j['rest']))))))
        t=[h for h in j['hits'] if h[2]<h[1]+j['r']+.005]
        print(j['n'],'h',j['h'],'t',j['t'],'rest',j['rest'],f'swing {sw:.0f}','len',j['len'],'r',j['r'],'st',j['s']['stiffness'],'g',j['s']['gravity'],'dr',j['s']['drag'],'dotyka',t)
