import json,glob,sys,os
for f in sorted(glob.glob(sys.argv[1]+'/*.json')):
    r=json.load(open(f)); n=os.path.basename(f)[:-5]; v=[min(1,o['max']) if o['on'] and o['top']>0 else 0 for o in r]; d=[b-a for a,b in zip(v,v[1:])]; t=[o['tip'] for o in r]
    s=[((b[0]-a[0])**2+(b[1]-a[1])**2)**.5 if a and b and (0<=a[1]<=1 and 0<=b[1]<=1) else 0 for a,b in zip(t,t[1:])]
    i=max(range(len(d)),key=lambda k:abs(d[k])); on=[k for k in range(1,len(r)) if v[k]>0 and v[k-1]==0]; off=[k for k in range(1,len(r)) if v[k]==0 and v[k-1]>0]
    print('%-16s krok gory %4.0f%% @%d | wejscie %s zejscie z %s | w spoczynku %.0f%% | krok czubka max %.0f%%'%(n,100*d[i],i+1,['%.0f%%@%d'%(100*v[k],k) for k in on],['%.0f%%@%d'%(100*v[k-1],k) for k in off],100*max(v),100*max(s)))
    if len(sys.argv)>2: print('   ',' '.join('%.0f'%(100*x) for x in v))
