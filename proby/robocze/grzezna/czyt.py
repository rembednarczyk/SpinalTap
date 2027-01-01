import json,sys,glob
A='/tmp/claude-0/s/999399459739/scratchpad/grzezna/out/'
n=0
for f in sorted(glob.glob(A+sys.argv[1]+'-*.jsonl')):
  for l in open(f):
    r=json.loads(l)
    if not isinstance(r,dict): print(r); continue
    n+=1
    print(r['name'],'| arr',r['arr'],'there',r.get('there'),'minD',r.get('minD'),'|',' '.join(f"{x[0][:3]}{x[1]:.0f}:{x[5]}" for x in r.get('st',[])[1:]),'| back',r.get('back'),'end',r.get('end'),'fin',r.get('fin'))
    for g in r.get('gr',[]): print('    GRZ',g)
print(n)
