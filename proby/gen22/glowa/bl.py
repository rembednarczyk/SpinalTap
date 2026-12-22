import bpy,sys
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=sys.argv[-1])
for o in bpy.data.objects:
    if o.type=='MESH': print('MESH',o.name,len(o.data.polygons),len(o.data.materials),[k.name for k in (o.data.shape_keys.key_blocks if o.data.shape_keys else [])],o.parent and o.parent.name)
