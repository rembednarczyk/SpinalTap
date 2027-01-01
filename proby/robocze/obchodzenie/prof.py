import json,sys
a,b=[json.load(open(f'/tmp/claude-0/s/999399459739/scratchpad/obchodzenie/prof-{w}/obch-prof.json')) for w in sys.argv[1:3]]
for k in ('incl','own'):
    d=sorted({*a[k],*b[k]},key=lambda f:-(b[k].get(f,0)-a[k].get(f,0)))
    print(k); 
    for f in d[:26]: print('  ',f,a[k].get(f,0),b[k].get(f,0))
    print('  ...'); 
    for f in d[-5:]: print('  ',f,a[k].get(f,0),b[k].get(f,0))
