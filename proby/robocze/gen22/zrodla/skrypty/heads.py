# Glowy obsady: kolor plaski, normalne, glebia, maska. Warianty glowy ganger: bez rysow twarzy, splaszczona, szerzej oczy.
import bpy, numpy as np, sys, math, os
from mathutils import Matrix, Vector
D=sys.argv[-1]; M='/home/user/SpinalTap/.claude/worktrees/adr0132-22-12/packages/app/public/models/'
RES=256
def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=8; s.cycles.use_denoising=False; s.cycles.max_bounces=1; s.cycles.transparent_max_bounces=16
    s.render.threads_mode='FIXED'; s.render.threads=2; s.render.resolution_x=s.render.resolution_y=RES; s.render.film_transparent=True
    s.view_settings.view_transform='Standard'
    vl=s.view_layers[0]; vl.use_pass_normal=True; vl.use_pass_z=True
    s.render.image_settings.file_format='OPEN_EXR_MULTILAYER'; s.render.image_settings.color_depth='32'; s.render.image_settings.exr_codec='NONE'
    return s
def flat(m):
    nt=m.node_tree; img=None
    for n in nt.nodes:
        if n.type=='TEX_IMAGE' and n.image and any(l.to_socket.name in('Base Color','Color','Color1','Color2','A','B') for l in n.outputs[0].links): img=img or n
    out=[n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'][0]
    e=nt.nodes.new('ShaderNodeEmission'); t=nt.nodes.new('ShaderNodeBsdfTransparent'); x=nt.nodes.new('ShaderNodeMixShader')
    if img: nt.links.new(img.outputs[0],e.inputs[0]); nt.links.new(img.outputs[1],x.inputs[0])
    else: x.inputs[0].default_value=1
    nt.links.new(t.outputs[0],x.inputs[1]); nt.links.new(e.outputs[0],x.inputs[2]); nt.links.new(x.outputs[0],out.inputs[0])
def job(name,f,var=None):
    s=setup(); bpy.ops.import_scene.gltf(filepath='/tmp/'+f if 0 else D+'/metryki/'+f)
    arm=[o for o in s.objects if o.type=='ARMATURE'][0]
    for o in list(s.objects):
        if o.type=='MESH' and not o.find_armature(): bpy.data.objects.remove(o)
    ms=[o for o in s.objects if o.type=='MESH']
    if name=='mori': print(sorted({m.name for o in ms for m in o.data.materials}))
    hb=arm.matrix_world@arm.pose.bones['J_Bip_C_Head'].head
    # wierzcholki glowy z siatek Face
    P=[]
    for o in ms:
        if 'Face' in o.name or 'Face' in o.data.name: P+= [o.matrix_world@v.co for v in o.data.vertices]
    P=np.array(P) if P else np.array([o.matrix_world@v.co for o in ms for v in o.data.vertices if (o.matrix_world@v.co).z>hb.z])
    eye=arm.matrix_world@arm.pose.bones['J_Adj_L_FaceEye'].head; chin=P[:,2].min(); 
    scale=(eye.z-chin); cz=eye.z+scale*.35
    for m in {m for o in ms for m in o.data.materials}:
        if var=='bezrysow' and any(k in m.name for k in('Eye','eye','Brow','brow','Mouth','mouth','Lash','lash','Face')) and 'SKIN' not in m.name.upper(): 
            nt=m.node_tree; out=[n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'][0]; t=nt.nodes.new('ShaderNodeBsdfTransparent'); nt.links.new(t.outputs[0],out.inputs[0])
        else: flat(m)
    if var in('plaska','oczy'):
        for o in ms:
            for v in (o.data.shape_keys.key_blocks[0].data if o.data.shape_keys else o.data.vertices):
                w=o.matrix_world@v.co
                if w.z<chin-.01: continue
                if var=='plaska': w.y=hb.y+(w.y-hb.y)*.6
                else:
                    if not('Face' in o.name or 'Face' in o.data.name): continue
                    for sx in(-1,1):
                        c=Vector((sx*abs(eye.x),0,eye.z)); r=math.hypot(w.x-c.x,w.z-c.z); R=.035
                        if r<R and w.y>0: k=1-.35*(1-(r/R)**2); w.x=c.x+(w.x-c.x)*k; w.z=c.z+(w.z-c.z)*k
                v.co=o.matrix_world.inverted()@w
    cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera=cam; cam.data.type='ORTHO'; cam.data.ortho_scale=scale*3.4; cam.data.clip_end=10
    for vn,a in(('przod',0),('skos',35)):
        r=math.radians(a); d=Vector((-math.sin(r),math.cos(r),0)); c=Vector((0,hb.y+.02,cz)); x=Vector((0,0,1)).cross(d)
        cam.matrix_world=Matrix.Translation(c+d*3)@Matrix((x,d.cross(x),d)).transposed().to_4x4()
        s.render.filepath=f'{D}/metryki/{name}_{vn}.exr'; bpy.ops.render.render(write_still=True)
        # odczyt przez viewer nie dziala bez okna: wczytanie warstw osobno w metr.py
J=[('mori','ganger.glb',None),('mori-bezrysow','ganger.glb','bezrysow'),('mori-plaska','ganger.glb','plaska'),('mori-oczy','ganger.glb','oczy'),('kaito','kaito.glb',None),('kurosawa','kurosawa.glb',None),('seki','seki.glb',None),('hana','mori.glb',None)]
for j in J: job(*j)
