import sys; sys.path.insert(0,__file__.rsplit('/',1)[0]); from bl import *
w=sys.argv[sys.argv.index('--')+1]; d=json.load(open(f'{H}/g/{w}-low.json')); bpy.ops.wm.read_factory_settings(use_empty=True); s=scena(800,900,24)
n=len(d['p'])//3; me=bpy.data.meshes.new('l'); me.from_pydata([(a[0],-a[2],a[1]) for a in d['p']],[],[[3*i,3*i+1,3*i+2] for i in range(n)]); u=me.uv_layers.new(name='u'); u.data.foreach_set('uv',np.array(d['uv'],np.float32).ravel()); c=me.color_attributes.new('kol','FLOAT_COLOR','POINT'); c.data.foreach_set('color',np.array([[*q,1] for q in d['c']],np.float32).ravel())
for f in me.polygons: f.use_smooth=True
me.use_auto_smooth=True; me.normals_split_custom_set_from_vertices([(a[0],-a[2],a[1]) for a in d['n']])
a=bpy.data.materials.new('a'); a.use_nodes=True; nt=a.node_tree; nt.nodes.clear(); o=nt.nodes.new('ShaderNodeOutputMaterial'); b=nt.nodes.new('ShaderNodeBsdfDiffuse'); t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(f'{H}/g/{w}-tex.png'); nt.links.new(t.outputs[0],b.inputs[0]); nt.links.new(b.outputs[0],o.inputs[0])
e=bpy.data.materials.new('e'); e.use_nodes=True; nt=e.node_tree; nt.nodes.clear(); o=nt.nodes.new('ShaderNodeOutputMaterial'); b=nt.nodes.new('ShaderNodeEmission'); t=nt.nodes.new('ShaderNodeVertexColor'); t.layer_name='kol'; g=nt.nodes.new('ShaderNodeGamma'); g.inputs[1].default_value=2.2; nt.links.new(t.outputs[0],g.inputs[0]); nt.links.new(g.outputs[0],b.inputs[0]); nt.links.new(b.outputs[0],o.inputs[0])
me.materials.append(a); me.materials.append(e)
for i,f in enumerate(me.polygons): f.material_index=d['lit'][3*i]
bpy.context.scene.collection.objects.link(bpy.data.objects.new('l',me)); slonce(3,40,-35)
G=np.array(d['punkty']['glowa']); sr=G+[.08,-.2,0]
for i,(oko,cel,mm) in enumerate([((.1,1.25,3.2),sr,70),((1.2,0.1,2.8),sr,70),((G[0]+.15,G[1]-.1,G[2]+1.2),G+[0,.05,0],85)]): kam(oko,cel,mm); s.render.filepath=f'{H}/g/low-{w}-{i}.png'; bpy.ops.render.render(write_still=True)
