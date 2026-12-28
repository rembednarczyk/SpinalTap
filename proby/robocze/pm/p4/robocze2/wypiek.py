import sys; sys.path.insert(0,__file__.rsplit('/',1)[0]); from bl import *; import bmesh
from mathutils.bvhtree import BVHTree
w=sys.argv[sys.argv.index('--')+1]; ROZ=int(sys.argv[sys.argv.index('--')+2])
CEL={'rzezba':dict(glowa=490,wlosy=310,wszczep=130,cialo=200,koszula=115,tors=110,klamry=66,kolnierz=56,proteza=520,mur=80,igla=36,szwy=36,nic=54,swiatla=56),
     'plaska':dict(glowa=480,wlosy=290,wszczep=130,cialo=120,koszula=80,tors=100,klamry=72,kolnierz=50,proteza=510,igla=36,szwy=30,nic=36,swiatla=50)}[w]
WAGA=dict(glowa=2.3,wlosy=1.1,wszczep=1.5,cialo=1.,koszula=.75,tors=.75,kolnierz=1.,klamry=1.,proteza=1.15,mur=.6)
bpy.ops.wm.read_factory_settings(use_empty=True); s=scena(64,64,1)
ob,m=wczytaj(f'{H}/g/{w}.npz',emisja=True)
def ucisz(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
# przycięcie kadru płaskorzeźby
def tnij(o,co,no):
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=co,plane_no=no,clear_outer=True); bm.to_mesh(o.data); bm.free()
if w=='plaska':
    for o in ob:
        if json.loads(o['m'])['gr']!='nic':
            tnij(o,(0,0,1.03),(0,0,-1)); tnij(o,(-.245,0,0),(-1,0,0))
else:
    for o in ob:
        q=json.loads(o['m'])
        if q['gr'] in('tors','koszula','cialo'): tnij(o,(0,-.014,0),(0,1,0))
# widoczność z ulicy: tylko ściany, które ktoś może zobaczyć
V=[];F=[];b=0
for o in ob:
    V+=[v.co.copy() for v in o.data.vertices]; F+=[[b+i for i in p.vertices] for p in o.data.polygons]; b+=len(o.data.vertices)
T=BVHTree.FromPolygons(V,F); K=[]
for el in (-75,-55,-35,-15,5):
    for az in range(-80,81,20): a,e=math.radians(az),math.radians(el); K.append(Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e))))
n0=n1=0
for o in ob:
    bm=bmesh.new(); bm.from_mesh(o.data); bm.normal_update(); wid=set()
    for f in bm.faces:
        c=f.calc_center_median(); pts=[c]+[c.lerp(v.co,.8) for v in f.verts]
        for d in K:
            if f.normal@d>.02 and any(T.ray_cast(p+f.normal*.0015+d*.0008,d)[0] is None for p in pts): wid.add(f); break
    n0+=len(bm.faces)
    for _ in range(1):
        wid|={g for f in list(wid) for e in f.edges for g in e.link_faces}
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if f not in wid],context='FACES'); n1+=len(bm.faces); bm.to_mesh(o.data); bm.free()
print('KULL',n0,n1)
grupy={}
for o in ob:
    q=json.loads(o['m']); g='klamry' if q['n']=='klamra' else q['gr']
    if q['lit'] and g not in('igla','szwy','nic'): g='swiatla'
    if len(o.data.polygons): grupy.setdefault(g,[]).append(o)
low=[]; lit=[]; gora={}
for g,l in grupy.items():
    kop=[]
    for o in l:
        k=o.copy(); k.data=o.data.copy(); s.collection.objects.link(k); kop.append(k)
        if g in('igla','szwy','nic','swiatla'):
            q=json.loads(o['m']); a=k.data.color_attributes.new('kol','FLOAT_COLOR','POINT'); c=hexa(q['kol']); a.data.foreach_set('color',np.tile([*(x*q['lit'] for x in c),1.],len(k.data.vertices)).astype(np.float32))
    bpy.ops.object.select_all(action='DESELECT'); [k.select_set(True) for k in kop]; bpy.context.view_layer.objects.active=kop[0]
    if len(kop)>1: bpy.ops.object.join()
    k=bpy.context.view_layer.objects.active; k.name='low_'+g; gora[g]=l
    bm=bmesh.new(); bm.from_mesh(k.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bmesh.ops.triangulate(bm,faces=bm.faces); n=len(bm.faces); bm.to_mesh(k.data); bm.free()
    k.data.use_auto_smooth=False
    if n>CEL[g]: md=k.modifiers.new('d','DECIMATE'); md.ratio=CEL[g]/n; md.use_collapse_triangulate=True; ucisz(k); bpy.ops.object.modifier_apply(modifier='d')
    print('LOW',g,n,len(k.data.polygons)); (lit if g in('igla','szwy','nic','swiatla') else low).append((g,k))
# UV
MT={}
for g,k in low:
    while k.data.uv_layers: k.data.uv_layers.remove(k.data.uv_layers[0])
    k.data.uv_layers.new(name='uv'); ucisz(k); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(75),island_margin=.0); bpy.ops.object.mode_set(mode='OBJECT')
    u=k.data.uv_layers[0].data; uv=np.empty(len(u)*2,np.float32); u.foreach_get('uv',uv); uv=uv.reshape(-1,2)
    # skala: tyle pikseli na metr, ile mówi waga
    A3=sum(p.area for p in k.data.polygons); A2=sum(abs(np.cross(uv[p.loop_start+1]-uv[p.loop_start],uv[p.loop_start+2]-uv[p.loop_start]))/2 for p in k.data.polygons); uv*=math.sqrt(A3/max(A2,1e-9))*WAGA[g]; u.foreach_set('uv',uv.ravel())
    k.data.materials.clear(); mm=bpy.data.materials.new('cel_'+g); mm.use_nodes=True; k.data.materials.append(mm); MT[g]=mm
    for p in k.data.polygons: p.material_index=0
bpy.ops.object.select_all(action='DESELECT'); [k.select_set(True) for _,k in low]; L=low[0][1]; bpy.context.view_layer.objects.active=L; bpy.ops.object.join()
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True,scale=True,margin=.004); bpy.ops.object.mode_set(mode='OBJECT')
for p in L.data.polygons: p.use_smooth=True
L.data.use_auto_smooth=True; L.data.auto_smooth_angle=math.radians(50)
# wypiek barwy i zacienienia z gęstej bryły
pusty=bpy.data.images.new('pusty',8,8)
def piecz(typ,sam,nazwa):
    im=bpy.data.images.new(nazwa,ROZ,ROZ,float_buffer=False); im.colorspace_settings.name='sRGB' if typ=='EMIT' else 'Non-Color'; im.pixels.foreach_set(np.zeros(ROZ*ROZ*4,np.float32)); s.cycles.samples=sam
    for g,k in lit: k.hide_render=True
    TT={g:mm.node_tree.nodes.new('ShaderNodeTexImage') for g,mm in MT.items()}
    for g in MT:
        for h,t in TT.items(): t.image=im if h==g else pusty; MT[h].node_tree.nodes.active=t
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in gora[g]]; L.select_set(True); bpy.context.view_layer.objects.active=L
        bpy.ops.object.bake(type=typ,use_selected_to_active=True,cage_extrusion=.018,max_ray_distance=.045,margin=4,use_clear=False)
    im.filepath_raw=f'{H}/g/{w}-{nazwa}.png'; im.file_format='PNG'; im.save()
if s.world is None: pass
s.world.light_settings.distance=.10
piecz('EMIT',4,'kolor'); piecz('AO',48,'ao')
# wynik
def tab(o,uvn=None):
    me=o.data; me.calc_normals_split(); P=[];N=[];U=[];C=[]; ca=me.color_attributes.get('kol'); ul=me.uv_layers[0].data if uvn else None
    for p in me.polygons:
        for li in p.loop_indices:
            l=me.loops[li]; v=me.vertices[l.vertex_index].co; P.append((v.x,v.z,-v.y)); n=l.normal; N.append((n.x,n.z,-n.y)); U.append(tuple(ul[li].uv) if ul else (-1,-1)); C.append(tuple(ca.data[l.vertex_index].color)[:3] if ca else (1,1,1))
    return P,N,U,C
P,N,U,C=tab(L,True); lt=[0]*len(P)
for g,k in lit: 
    k.data.use_auto_smooth=False; a=tab(k); P+=a[0];N+=a[1];U+=a[2];C+=a[3];lt+=[1]*len(a[0])
json.dump(dict(p=np.round(P,5).tolist(),n=np.round(N,3).tolist(),uv=np.round(U,5).tolist(),c=np.round(C,4).tolist(),lit=lt,punkty=m),open(f'{H}/g/{w}-low.json','w')); print('RAZEM',len(P)//3)
