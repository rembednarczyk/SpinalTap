import json,sys
G={'glowa':['Bip_C_Head'],'wlosy':['*hair'],'tulow':['Bip_C_Hips','Bip_C_Spine','Bip_C_Chest','Bip_C_UpperChest','Bip_Shoulder','Sec_Bust'],'ramie':['Bip_UpperArm','Bip_LowerArm'],'dlon':['Bip_Hand','Bip_Index','Bip_Middle','Bip_Ring','Bip_Little','Bip_Thumb'],'udo':['Bip_UpperLeg'],'lydka':['Bip_LowerLeg'],'but':['Bip_Foot','Bip_ToeBase'],'spodn':['Sec_SkirtBack','Sec_SkirtSide','Sec_SkirtFront'],'rekaw':['Sec_TipSleeve','Sec_LowerSleeve']}
print('%-10s %-7s %4s '%('kto','jak','v')+' '.join('%6s'%k for k in G)+'   min')
for l in open(sys.argv[1]):
    r=json.loads(l); m=r['mm']; row=[]
    for g,ks in G.items():
        v=[m[k] for k in ks if k in m]; row.append('%6d'%min(v) if v else '     -')
    print('%-10s %-7s %4s '%(r['cast'],r['how'],r['v'])+' '.join(row)+'  %5d'%min(v for k,v in m.items() if not k.startswith('*')))
