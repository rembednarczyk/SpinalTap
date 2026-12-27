import json,sys
# prędkość bioder i głowy w świecie, cm na klatkę; wysunięcie bioder przed korzeniem
for d in sys.argv[3:]:
    R=[r for r in json.load(open(f'{d}/{sys.argv[1]}.json'))['rows'] if r['her']]; a,b=map(int,sys.argv[2].split(','))
    print(d)
    for p,q in zip(R,R[1:]):
        if a<=q['step']<=b:
            f=lambda k:((q['w'+k][0]-p['w'+k][0])**2+(q['w'+k][2]-p['w'+k][2])**2)**.5*100
            print(q['step'],q['act'],'korzen %.1f biodra %.1f glowa %.1f'%(((q['x']-p['x'])**2+(q['z']-p['z'])**2)**.5*100,f('hips'),f('head')),'lead b %.1f g %.1f y %.1f'%(q['hips'][2]*100,q['head'][2]*100,q['hips'][1]*100))
