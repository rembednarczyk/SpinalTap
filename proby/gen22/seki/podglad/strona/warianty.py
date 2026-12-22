# Pliki probne z ganger.vrm: zmiana samego JSON (szkielet), zeby zobaczyc, co silnik zrobi z innym cialem.
import json,struct,sys,copy
src,out=sys.argv[1:3]
b=open(src,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; J=json.loads(b[20:20+n]); rest=b[20+n:]
def save(j,name):
    d=json.dumps(j,separators=(',',':')).encode(); d+=b' '*(-len(d)%4)
    open(f'{out}/{name}','wb').write(struct.pack('<4sII',b'glTF',2,20+len(d)+len(rest))+struct.pack('<I4s',len(d),b'JSON')+d+rest)
def node(j,name): return next(x for x in j['nodes'] if x.get('name')==name)
j=copy.deepcopy(J); node(j,'J_Bip_L_LowerLeg')['name']='Proteza_L_LowerLeg'; save(j,'bez-goleni.vrm')
j=copy.deepcopy(J)  # dziecko: krotkie nogi, wieksza glowa, przez skale kosci
for s in 'LR':
    node(j,f'J_Bip_{s}_UpperLeg')['scale']=[.8,.72,.8]; node(j,f'J_Bip_{s}_UpperArm')['scale']=[.8,.8,.8]
node(j,'J_Bip_C_Head')['scale']=[1.35]*3; save(j,'dziecko-kosci.vrm')
j=copy.deepcopy(J)  # bardzo gruby: tulow i konczyny 1.6 w szerz przez skale kosci
node(j,'J_Bip_C_Spine')['scale']=[1.6,1,1.7]; save(j,'gruby-kosci.vrm')
