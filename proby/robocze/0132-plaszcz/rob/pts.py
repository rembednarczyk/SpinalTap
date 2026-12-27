import json,sys,numpy as np
f,clip,i=sys.argv[1:4]; P=next(iter(json.load(open(f+'.poz.json')).values()))[clip][int(i)]
for s in 'LR':
    print(s)
    for c in range(5): print(c,[ (np.array(P[f'J_Sheet_plaszcz_{s}_{c}_{r}'])[12:15]*100).round(0).tolist() for r in range(4)])
for n in ('J_Bip_L_UpperLeg','J_Bip_L_LowerLeg','J_Bip_C_Hips'): print(n,(np.array(P[n])[12:15]*100).round(0).tolist())
