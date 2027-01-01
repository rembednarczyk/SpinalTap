import bpy,sys,math
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:]; clip,out=a[0],a[1]; ks=[int(x) for x in a[2].split(',')]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=''); bot=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
old=set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=clip); src=[o for o in bpy.data.objects if o not in old and o.type=='ARMATURE'][0]
bot.animation_data_create(); bot.animation_data.action=src.animation_data.action
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=6; sc.cycles.use_denoising=False; sc.render.resolution_x=260; sc.render.resolution_y=400; sc.render.threads_mode='FIXED'; sc.render.threads=2
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.8,.85,.9,1)
L=bpy.data.lights.new('s','SUN'); L.energy=2.5; lo=bpy.data.objects.new('s',L); lo.rotation_euler=(.8,.3,.5); sc.collection.objects.link(lo)
c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=2.15; co=bpy.data.objects.new('c',c); sc.collection.objects.link(co); sc.camera=co
for v,ang in(('przod',-25),('tyl',160)):
    r=math.radians(ang); co.location=(5*math.sin(r),-5*math.cos(r),.95); co.rotation_euler=(math.pi/2,0,r)
    for i,k in enumerate(ks):
        sc.frame_set(k+1); sc.render.filepath=f'{out}-{v}-{i:02d}.png'; bpy.ops.render.render(write_still=True)
