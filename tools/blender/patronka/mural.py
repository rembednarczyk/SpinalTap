import sys; sys.path.insert(0,__file__.rsplit('/',1)[0]); from bl import *
import bl
_M=bl._M
# prostokąt malunku w skali człowieka: u -.25...46, y .885...1.755 (skala 6: 4,26 x 5,22 m)
U0,U1,Y0,Y1=-.25,.46,.735,1.755; W_=1424; H_=int(W_*(Y1-Y0)/(U1-U0))
def widok():
    c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); s.collection.objects.link(c); s.camera=c; c.data.type='ORTHO'; c.data.ortho_scale=max(U1-U0,Y1-Y0); c.location=((U0+U1)/2,-3,(Y0+Y1)/2); c.rotation_euler=(math.pi/2,0,0)
for typ in('barwa','swiatlo'):
    bpy.ops.wm.read_factory_settings(use_empty=True); _M.clear(); s=scena(W_,H_,16 if typ=='barwa' else 64,(0,0,0) if typ=='barwa' else (.25,.25,.25)); s.render.film_transparent=True
    bez=lambda q:not(q['gr'] in('igla','szwy','nic') or q['lit'])
    ob,m=wczytaj(f'{H}/g/mural.npz',emisja=typ=='barwa',filtr=bez); widok()
    if typ=='swiatlo':
        b=bpy.data.materials.new('b'); b.use_nodes=True; b.node_tree.nodes.clear(); o=b.node_tree.nodes.new('ShaderNodeOutputMaterial'); d=b.node_tree.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value=(.8,.8,.8,1); b.node_tree.links.new(d.outputs[0],o.inputs[0])
        for q in ob: q.data.materials.clear(); q.data.materials.append(b)
        slonce(3,50,-40)
        L=s.view_layers[0]; L.use_pass_normal=True; L.use_pass_z=True; L.use_pass_object_index=True
        for i,q in enumerate(ob): q.pass_index=i+1
        s.use_nodes=True; n=s.node_tree; r=n.nodes.new('CompositorNodeRLayers'); f=n.nodes.new('CompositorNodeOutputFile'); f.base_path=f'{H}/g/exr'; f.format.file_format='OPEN_EXR'; f.format.color_depth='32'
        f.file_slots.clear()
        for k in('Depth','Normal','IndexOB'): f.file_slots.new(k); n.links.new(r.outputs[k],f.inputs[k])
        cc=n.nodes.new('CompositorNodeComposite'); n.links.new(r.outputs['Image'],cc.inputs[0])
        s.view_layers[0].samples=0
    s.render.filepath=f'{H}/g/mural-{typ}.png'; bpy.ops.render.render(write_still=True)
# exr -> npy
for k in('Depth','Normal','IndexOB'):
    import glob; i=bpy.data.images.load(glob.glob(f'{H}/g/exr/{k}*.exr')[0]); a=np.empty(len(i.pixels),np.float32); i.pixels.foreach_get(a); np.save(f'{H}/g/m-{k}.npy',a.reshape(i.size[1],i.size[0],-1)[::-1])
