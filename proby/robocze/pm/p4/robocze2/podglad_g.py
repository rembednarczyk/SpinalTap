# blender -b -P: szybki podgląd głowy
import bpy,numpy as np,sys,math,os
H=os.path.dirname(os.path.abspath(__file__)); bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n,img):
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); o=nt.nodes.new('ShaderNodeOutputMaterial'); d=nt.nodes.new('ShaderNodeBsdfDiffuse'); t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(H+'/g/'+img); nt.links.new(t.outputs[0],d.inputs[0]); nt.links.new(d.outputs[0],o.inputs[0]); m.use_backface_culling=False; return m
M={'skora':mat('s','skora.png'),'detal':mat('d','detal.png')}
z=np.load(H+'/g/glowa.npz')
i=0
while f'{i}_p' in z:
    p=z[f'{i}_p']; me=bpy.data.meshes.new(str(i)); me.from_pydata([(-a[0],-a[2],a[1]) for a in p],[],z[f'{i}_t'].tolist()); u=me.uv_layers.new(); uv=z[f'{i}_uv']
    for l in me.loops: u.data[l.index].uv=(uv[l.vertex_index][0],1-uv[l.vertex_index][1])
    for f in me.polygons: f.use_smooth=True
    me.materials.append(M[str(z[f'{i}_s']).split('|')[0]]); ob=bpy.data.objects.new(str(i),me); bpy.context.scene.collection.objects.link(ob); i+=1
s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=32; s.cycles.use_denoising=False; s.cycles.device='CPU'; s.render.resolution_x=700; s.render.resolution_y=800; s.view_settings.view_transform='Standard'
w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.8,.95,1); w.node_tree.nodes['Background'].inputs[1].default_value=.8
L=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN')); L.data.energy=2; L.rotation_euler=(math.radians(50),0,math.radians(-40)); s.collection.objects.link(L)
c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); s.collection.objects.link(c); s.camera=c; c.data.lens=85
from mathutils import Vector
for n,az,el in (('a',0,0),('b',35,0),('c',-35,-15)):
    a,e=math.radians(az),math.radians(el); d=Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e))); t=Vector((0,-1,9)); c.location=t+d*78; c.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); s.render.filepath=H+f'/g/p{n}.png'; bpy.ops.render.render(write_still=True)
