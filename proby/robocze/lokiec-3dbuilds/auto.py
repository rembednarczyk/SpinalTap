import bpy,time,sys,numpy as np
O='/tmp/claude-0/s/999399459739/scratchpad/lokiec-3dbuilds/'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_mesh.stl(filepath=O+'lokiec.stl')
o=bpy.context.object; t=time.time()
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-4); bpy.ops.object.mode_set(mode='OBJECT')
n=len(o.data.polygons); m=o.modifiers.new('d','DECIMATE'); m.ratio=550/n; m.use_collapse_triangulate=True
bpy.ops.object.modifier_apply(modifier='d')
print('AUTO',n,'->',len(o.data.polygons),'s',round(time.time()-t,2))
bpy.ops.wm.save_as_mainfile(filepath=O+'auto.blend')
sc=bpy.context.scene; sc.render.engine='BLENDER_WORKBENCH'; sc.render.resolution_x=sc.render.resolution_y=640
sc.display.shading.show_object_outline=True
c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=165; k=bpy.data.objects.new('c',c); sc.collection.objects.link(k); sc.camera=k
from mathutils import Vector
d=Vector((1,-1,.5)).normalized(); k.location=d*400; k.rotation_euler=d.to_track_quat('Z','Y').to_euler(); c.clip_end=1000
w=o.modifiers.new('w','WIREFRAME'); w.thickness=.5; w.use_replace=False
sc.render.filepath=O+'auto.png'; bpy.ops.render.render(write_still=True)
