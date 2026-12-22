from kroj import *
v=base()['v'];N=v.J['nodes'];ix={m.get('name'):i for i,m in enumerate(N)}
for n in('R_Hand','R_LowerArm','R_UpperArm','L_UpperLeg','L_LowerLeg','C_Hips','C_Spine','L_Foot'): print(n,np.round(v.wpos(ix['J_Bip_'+n]),3))
P=base()['P'];
F=base()['F']
for y in(.70,.74,.78,.82,.86,.90,.94,.98,1.02,1.06,1.1,1.15,1.2,1.25):
    x=np.linspace(0,.25,251);
    for z in(0,): 
        d=at(F,np.stack([x,x*0+y,x*0-.002],1));o=x[d<0]
    z=np.linspace(-.2,.2,401);dd=at(F,np.stack([z*0+.06,z*0+y,z],1));q=z[dd<0];print(y,'polszer',o.max() if len(o) else None,'przod/tyl @x=.06',q.min().round(3),q.max().round(3))
def lab(h):
    c=hx(h);c=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4);X=np.array([[.4124,.3576,.1805],[.2126,.7152,.0722],[.0193,.1192,.9505]])@c/np.array([.9505,1,1.089]);f=np.where(X>.008856,np.cbrt(X),7.787*X+16/116);return np.array([116*f[1]-16,500*(f[0]-f[1]),200*(f[1]-f[2])])
Z=dict(Hebi='#4fa85c',Tessen='#2f4a6b',mundur='#22324a',kamiz='#6b7352',spodK='#56627a',Kaito='#8d4a26',Mori='#c9c2b0',port='#b5652b')
for h in('#23235a','#2a2a4e','#2b2847','#2d2a4a','#2f2a48','#b08d3c','#a08d63','#998a66','#a3926c','#bba58c','#b39a80','#3b4468','#3f4260','#655f58','#6b645c'): print(h,'L',lab(h)[0].round(1),{k:float(np.linalg.norm(lab(h)-lab(q)).round(1)) for k,q in Z.items()})
