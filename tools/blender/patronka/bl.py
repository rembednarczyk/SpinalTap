import bpy,numpy as np,json,math,os
from mathutils import Vector
H=os.path.dirname(os.path.abspath(__file__))
lin=lambda c:tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)
hexa=lambda h:tuple(int(h[i:i+2],16)/255 for i in (1,3,5))
_M={}
def mat(kol,tex,lit,emisja=False):
    k=(kol,tex,lit>0,emisja)
    if k in _M: return _M[k]
    m=bpy.data.materials.new(str(k)); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); o=nt.nodes.new('ShaderNodeOutputMaterial'); d=nt.nodes.new('ShaderNodeEmission' if emisja or lit else 'ShaderNodeBsdfDiffuse')
    if tex: t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(f'{H}/g/{tex}.png',check_existing=True); nt.links.new(t.outputs[0],d.inputs[0])
    else: d.inputs[0].default_value=(*lin(hexa(kol)),1)
    nt.links.new(d.outputs[0],o.inputs[0]); _M[k]=m; return m
def wczytaj(pl,emisja=False,filtr=None):
    z=np.load(pl); out=[]; i=0
    while f'{i}_p' in z:
        q=json.loads(str(z[f'{i}_m'])); p,t=z[f'{i}_p'],z[f'{i}_t']; i+=1
        if filtr and not filtr(q): continue
        i-=1; me=bpy.data.meshes.new(q['n']); me.from_pydata([(a[0],-a[2],a[1]) for a in p],[],t.tolist())
        if f'{i}_uv' in z:
            u=me.uv_layers.new(name='tex'); uv=z[f'{i}_uv'][[l.vertex_index for l in me.loops]]; u.data.foreach_set('uv',np.stack([uv[:,0],1-uv[:,1]],1).astype(np.float32).ravel())
        for f in me.polygons: f.use_smooth=True
        if q['ostre']: me.use_auto_smooth=True; me.auto_smooth_angle=math.radians(40)
        elif f'{i}_n' in z: me.use_auto_smooth=True; me.normals_split_custom_set_from_vertices([(a[0],-a[2],a[1]) for a in z[f'{i}_n']])
        me.materials.append(mat(q['kol'],q['tex'],q['lit'],emisja)); ob=bpy.data.objects.new(q['n'],me); bpy.context.scene.collection.objects.link(ob); ob['m']=json.dumps(q); out.append(ob); i+=1
    return out,json.loads(str(z['punkty']))
def scena(w=700,h=900,s_=24,tlo=(.35,.36,.5)):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=s_; s.cycles.use_denoising=False; s.render.resolution_x=w; s.render.resolution_y=h; s.view_settings.view_transform='Standard'
    W=bpy.data.worlds.new('w'); s.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[0].default_value=(*tlo,1); W.node_tree.nodes['Background'].inputs[1].default_value=1.2; return s
def slonce(e,rx,rz): L=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN')); L.data.energy=e; L.data.angle=.02; L.rotation_euler=(math.radians(rx),0,math.radians(rz)); bpy.context.scene.collection.objects.link(L)
def kam(oko,cel,mm=60): 
    s=bpy.context.scene; c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); s.collection.objects.link(c); s.camera=c; c.data.lens=mm; f=lambda a:Vector((a[0],-a[2],a[1])); c.location=f(oko); c.rotation_euler=(f(cel)-f(oko)).to_track_quat('-Z','Y').to_euler(); return c
