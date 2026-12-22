# przybliżony przegląd obsady: pliki gry + odcienie z looks.json, wzór TINT z toon-shader.ts:314, bez akcesoriów doczepianych
import bpy,json,sys,math,os
from mathutils import Matrix,Vector,Quaternion
a=sys.argv[sys.argv.index('--')+1:];out,names,mode=a[0],a[1].split(','),a[2]
H=os.path.dirname(os.path.abspath(__file__))
R='/home/user/SpinalTap/.claude/worktrees/adr0132-22-12/packages/app/public/models/'
L=json.load(open(H+'/looks.json'));bpy.ops.wm.read_factory_settings(use_empty=True)
hexc=lambda h:tuple(int(h[i:i+2],16)/255 for i in(1,3,5))
SK=hexc('#f6e2d6')
def part(n):
    if n.endswith('SKIN'):return 'skin'
    if 'HAIR' in n:return 'hair'
    if 'Brow' in n:return 'brow'
    if 'Tops' in n or 'Onepice' in n:return 'top'
    if 'Bottoms' in n:return 'bottom'
    if 'Accessory' in n:return 'tie'
def remat(m,v):
    nt=m.node_tree;img=None
    for n in nt.nodes:
        if n.type=='TEX_IMAGE' and n.image: img=n.image;break
    b=nt.nodes.get('Principled BSDF') or next((n for n in nt.nodes if n.type in('BSDF_PRINCIPLED','EMISSION')),None)
    nt.nodes.clear();N=nt.nodes.new;K=nt.links.new
    o=N('ShaderNodeOutputMaterial');e=N('ShaderNodeEmission')
    p=part(m.name.split('.')[0]);c=(1,1,1);tint=False
    if v:
        if p=='skin' and v.get('skin'): c=tuple(min(1,x/y) for x,y in zip(hexc(v['skin']),SK))
        elif p in('hair','top','bottom','tie') and v.get(p): c=hexc(v[p]);tint=True
        elif p=='brow' and v.get('hair'): c=hexc(v['hair'])
    if 'EyeExtra' in m.name:
        t=N('ShaderNodeBsdfTransparent');K(t.outputs[0],o.inputs[0]);return
    if img: img.colorspace_settings.name='Non-Color';t=N('ShaderNodeTexImage');t.image=img;col=t.outputs[0]
    else: r=N('ShaderNodeRGB');r.outputs[0].default_value=(.6,.6,.6,1);col=r.outputs[0]
    if tint:
        d=N('ShaderNodeVectorMath');d.operation='DOT_PRODUCT';K(col,d.inputs[0]);d.inputs[1].default_value=(.299,.587,.114)
        q=N('ShaderNodeMath');q.operation='MULTIPLY_ADD';K(d.outputs['Value'],q.inputs[0]);q.inputs[1].default_value=.85;q.inputs[2].default_value=.3;col=q.outputs[0]
    mu=N('ShaderNodeVectorMath');mu.operation='MULTIPLY';K(col,mu.inputs[0]);mu.inputs[1].default_value=c
    g=N('ShaderNodeNewGeometry');dt=N('ShaderNodeVectorMath');dt.operation='DOT_PRODUCT';K(g.outputs['Normal'],dt.inputs[0]);dt.inputs[1].default_value=Vector((-.5,-.6,.6)).normalized()
    s=N('ShaderNodeMath');s.operation='GREATER_THAN';K(dt.outputs['Value'],s.inputs[0]);s.inputs[1].default_value=.05
    s2=N('ShaderNodeMath');s2.operation='MULTIPLY_ADD';K(s.outputs[0],s2.inputs[0]);s2.inputs[1].default_value=.28;s2.inputs[2].default_value=.72
    if 'EYE' in m.name or 'FACE' in m.name: s2.inputs[1].default_value=0;s2.inputs[2].default_value=1
    m2=N('ShaderNodeVectorMath');m2.operation='SCALE';K(mu.outputs[0],m2.inputs[0]);K(s2.outputs[0],m2.inputs['Scale']);K(m2.outputs[0],e.inputs[0])
    if img:
        tr=N('ShaderNodeBsdfTransparent');mx=N('ShaderNodeMixShader');gt=N('ShaderNodeMath');gt.operation='GREATER_THAN';K(t.outputs[1],gt.inputs[0]);gt.inputs[1].default_value=.5
        K(gt.outputs[0],mx.inputs[0]);K(tr.outputs[0],mx.inputs[1]);K(e.outputs[0],mx.inputs[2]);K(mx.outputs[0],o.inputs[0])
    else:K(e.outputs[0],o.inputs[0])
def turn(arm,b,axis,ang):
    pb=arm.pose.bones.get(b)
    if not pb:return
    M=arm.matrix_world@pb.matrix;h=M.translation.copy()
    N=Matrix.Translation(h)@Matrix.Rotation(ang,4,axis)@Matrix.Translation(-h)@M
    pb.matrix=arm.matrix_world.inverted()@N;bpy.context.view_layer.update()
step=float(a[3]) if len(a)>3 else .72;zoomz=1.0
for i,n in enumerate(names):
    raw=n.endswith('.vrm');x=dict(url=n,scale=1,v=None) if raw else (L['cast'].get(n) or L['bg'][n])
    v=x['v'];before=set(bpy.data.objects);mb=set(bpy.data.materials)
    tmp=H+'/b/'+x['url'].replace('.vrm','.glb')
    if not os.path.exists(tmp): open(tmp,'wb').write(open(R+x['url'],'rb').read())
    bpy.ops.import_scene.gltf(filepath=tmp)
    new=[o for o in bpy.data.objects if o not in before]
    for m in [m for m in bpy.data.materials if m not in mb]:
        if m.node_tree:remat(m,v)
    arm=next(o for o in new if o.type=='ARMATURE')
    for o in new:
        if o.type=='MESH' and o.name.startswith('Icosphere'): o.hide_render=True
    f=(v or {}).get('figure',dict(stoop=0,build=1));sc=x['scale']
    bpy.context.view_layer.update();lft=arm.pose.bones['J_Bip_L_UpperArm'];sx=1 if (arm.matrix_world@lft.head).x>0 else -1
    # ramiona w dół; przód po imporcie w +y
    turn(arm,'J_Bip_L_UpperArm',(0,1,0),sx*math.radians(72));turn(arm,'J_Bip_R_UpperArm',(0,1,0),-sx*math.radians(72))
    fy=1 if (arm.matrix_world@arm.pose.bones['J_Bip_L_ToeBase'].head).y>(arm.matrix_world@arm.pose.bones['J_Bip_L_Foot'].head).y else -1
    for b,s in(('J_Bip_C_Spine',.3),('J_Bip_C_Chest',.25),('J_Bip_C_UpperChest',.15),('J_Bip_C_Neck',.3)):
        if f['stoop']: turn(arm,b,(1,0,0),-fy*f['stoop']*s)
    if f['stoop']: turn(arm,'J_Bip_C_Head',(1,0,0),fy*f['stoop'])
    g=lambda b:arm.matrix_world@arm.pose.bones[b].head
    print('GLOWA',n,'głowa przed biodrami cm %.1f'%(100*sc*f['build']*fy*(g('J_Bip_C_Head').y-g('J_Bip_C_Hips').y)),'wys. kości głowy m %.2f'%(sc*g('J_Bip_C_Head').z))
    yaw=(math.pi if fy>0 else 0)+(math.radians(28) if mode in('q','h') else math.pi/2 if mode=='s' else 0)
    root=bpy.data.objects.new('r%d'%i,None);bpy.context.scene.collection.objects.link(root)
    for o in new:
        if o.parent is None:o.parent=root
    root.matrix_world=Matrix.Translation((i*step,0,0))@Matrix.Rotation(yaw,4,'Z')@Matrix.Diagonal((sc*f['build'],sc*f['build'],sc,1))
    if mode=='h':
        bpy.context.view_layer.update();h=(arm.matrix_world@arm.pose.bones['J_Bip_C_Head'].head).z; root.location.z=1.5-h
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=6;sc.cycles.use_denoising=False;sc.render.threads_mode='FIXED';sc.render.threads=2
sc.view_settings.view_transform='Raw';sc.cycles.transparent_max_bounces=24;sc.cycles.max_bounces=0
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.62,.64,.68,1)
c=bpy.data.cameras.new('c');c.type='ORTHO';co=bpy.data.objects.new('c',c);sc.collection.objects.link(co);sc.camera=co
W=len(names)*step
if mode=='h': hh=.40;z=1.60
else: hh=2.05;z=.98
co.matrix_world=Matrix.Translation(((len(names)-1)*step/2,-5,z))@Matrix.Rotation(math.pi/2,4,'X')
px=float(a[4]) if len(a)>4 else 300
sc.render.resolution_x=int(W*px);sc.render.resolution_y=int(hh*px);c.ortho_scale=max(W,hh);sc.render.filepath=out;bpy.ops.render.render(write_still=True)
