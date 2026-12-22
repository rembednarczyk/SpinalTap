"""Uzupełnienie: przenikanie kręgosłupa, odkształcenie segmentów, materiały, rozmiar GLB, widoczność samej głowy."""
import sys,time; sys.path.insert(0,__file__.rsplit('/',1)[0]); src=open(__file__.rsplit('/',1)[0]+'/koncowy.py').read().split("if who=='m':")[0]; exec(src)
def mats():
    o=[o for o in bpy.data.objects if o.type=='MESH']; return len(o),len({m.name for q in o for m in q.data.materials})
def glb(mods,arm,n):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in mods+[arm]]; m=mods[0].data.materials[0]; nt=m.node_tree; b=nt.nodes.new('ShaderNodeBsdfPrincipled'); t=[k for k in nt.nodes if k.type=='TEX_IMAGE'][0]
    nt.links.new(t.outputs[0],b.inputs['Base Color']); nt.links.new(b.outputs[0],[k for k in nt.nodes if k.type=='OUTPUT_MATERIAL'][0].inputs[0]); pose(arm,{})
    bpy.ops.export_scene.gltf(filepath=TMP+n+'.glb',use_selection=True,export_animations=False,export_apply=False); return os.path.getsize(TMP+n+'.glb')
s,arm,mods,rep,ob=kobieta(); o=mods[0]; print('k obiekty, materialy',mats())
R=lambda k,a='x':stoi(extra={J+'C_Spine':[(x,18*k)],J+'C_Chest':[(x,18*k)],J+'C_UpperChest':[(x,14*k)],J+'C_Neck':[(x,10*k)]})
P={'stoi':stoi(),'pochyl60':R(1),'odchyl25':R(-.4),'skret66':stoi(extra={J+'C_Spine':[((0,0,1),12)],J+'C_Chest':[((0,0,1),12)],J+'C_UpperChest':[((0,0,1),12)],J+'C_Neck':[((0,0,1),30)]})}
b,out=check(arm,mods,ob,P)
for k,v in out.items(): print(k,sorted(v,key=lambda q:-q[3])[:6])
def lens():
    V,T,g=ev(o); V=np.array(V); E=np.array([(a,b) for t in T for a,b in ((t[0],t[1]),(t[1],t[2]))]); nm=list(o['czesci']); return np.linalg.norm(V[E[:,0]]-V[E[:,1]],axis=1),np.array([nm[g[e]-1].split('_')[0] for e in E[:,0]])
pose(arm,{}); l0,k=lens()
for n in P:
    pose(arm,P[n]); l,_=lens(); r=l/np.maximum(l0,1e-9); print('odksztalcenie',n,{q:[round(float(r[(k==q)&(l0>.004)].min()),3),round(float(r[(k==q)&(l0>.004)].max()),3)] for q in ('segment','gniazdo','przegub','kabel')})
print('GLB kregoslup',glb(mods,arm,'k'),'atlas',os.path.getsize(TMP+'atlas.png'))
s,arm,mods,rep,ob=mezczyzna(); print('m obiekty, materialy',mats()); pose(arm,stoi()); A=dist(60,(0,0)); mods[1].hide_render=True; B=dist(60,(0,0)); print('WIDOCZNOSC gniazda glowy',cmp(A,B)); mods[1].hide_render=False; print('GLB ramie+glowa',glb(mods,arm,'m'))
