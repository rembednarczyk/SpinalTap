import json,sys
a,b=[json.load(open(f'{sys.argv[0].rsplit("/",1)[0]}/{n}.json')) for n in sys.argv[1:3]]
for k in a:
    x,y=a[k],b[k]
    f=lambda v:f"slid {v['slide']} deep {v['deep']} ms {v['ms']}"
    print(k.ljust(24),f(x),'|',f(y))
    print(' '*24,*[f"{j[:8]} {x['most'][j]['far']}@{x['most'][j]['t']}>{y['most'][j]['far']}@{y['most'][j]['t']}" for j in x['most'] if 'Toe' not in j])
