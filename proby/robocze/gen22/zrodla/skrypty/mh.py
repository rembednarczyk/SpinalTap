import bpy, numpy as np, gzip, sys, math
from mathutils import Matrix, Vector
D=sys.argv[-1]
V=[];F=[];g=''
keep=lambda g: g in('body','helper-l-eye','helper-r-eye')
for l in open(D+'/mh/base.obj'):
    if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '): g=l.split()[1]
    elif l.startswith('f ') and keep(g): F.append([int(x.split('/')[0])-1 for x in l.split()[1:]])
V=np.array(V); print('MH faces',len(F),'verts used',len({i for f in F for i in f}))
def tgt(n):
    d=np.zeros_like(V)
    for l in gzip.open(f'{D}/mh/{n}.target.gz','rt'):
        p=l.split()
        if len(p)==4 and p[0].isdigit(): d[int(p[0])]=[float(x) for x in p[1:]]
    return d
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=24; s.cycles.use_denoising=False
s.render.threads_mode='FIXED'; s.render.threads=2; s.render.resolution_x=300; s.render.resolution_y=360
w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.35,.35,.35,1)
sun=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN')); sun.data.energy=3; sun.rotation_euler=(math.radians(50),0,math.radians(-35)); s.collection.objects.link(sun)
mat=bpy.data.materials.new('m'); mat.use_nodes=True
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera=cam; cam.data.type='ORTHO'
res={}
bodyv=np.array(sorted({i for f in F for i in f}))
for n in ['asian-male-young','asian-male-old','asian-female-young','asian-female-old']:
    P=V+tgt(n); P=np.stack([P[:,0],-P[:,2],P[:,1]],1)*0.1
    b=P[bodyv]; h=np.ptp(b[:,2]); top=b[:,2].max(); res[n]=P
    head=b[b[:,2]>top-0.23]; print(n,'wzrost m',round(h,3),'szer. glowy cm',round(100*np.ptp(head[np.abs(head[:,0])<.12][:,0]),1))
    me=bpy.data.meshes.new(n); me.from_pydata(P.tolist(),[],F); me.polygons.foreach_set('use_smooth',[True]*len(F)); me.materials.append(mat)
    o=bpy.data.objects.new(n,me); s.collection.objects.link(o)
    cam.data.ortho_scale=0.34
    for vn,a in(('przod',0),('skos',40),('bok',90)):
        r=math.radians(a); d=Vector((math.sin(r),-math.cos(r),0)); c=Vector((0,head[:,1].mean()*0+ -0.03,top-0.125))
        z=d; x=Vector((0,0,1)).cross(z); cam.matrix_world=Matrix.Translation(c+d*2)@Matrix((x,z.cross(x),z)).transposed().to_4x4()
        s.render.filepath=f'{D}/mh/{n}_{vn}.png'; bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(o)
for a in('male','female'):
    y,o=res[f'asian-{a}-young'],res[f'asian-{a}-old']; top=y[bodyv][:,2].max(); hv=bodyv[y[bodyv][:,2]>top-.23]
    d=o[hv]-y[hv]; d=d-np.median(d,0); m=np.linalg.norm(d,axis=1)*1000
    print(a,'glowa: przesuniecie mm srednia/95c/max',m.mean().round(1),np.percentile(m,95).round(1),m.max().round(1))
