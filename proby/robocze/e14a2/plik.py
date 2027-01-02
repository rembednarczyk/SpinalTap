"""Plik tylko do zdjęć: postać bez ubrania z ciałem widocznym. plik.py <wyjście> [cialo.pkl]"""
from lib import *
import glb,io
def strona(src,out,body):
    g=glb.Glb(src);J=g.json;B=bytearray(g.bin);names=[m['name'] for m in J['materials']]
    def view(b):
        B.extend(b'\0'*(-len(B)%4));J['bufferViews'].append({'buffer':0,'byteOffset':len(B),'byteLength':len(b)});B.extend(b);return len(J['bufferViews'])-1
    def acc(a,ty,mm=False):
        e={'bufferView':view(a.tobytes()),'componentType':glb.CODES[a.dtype.str],'count':len(a),'type':ty}
        if mm:e.update(min=a.min(0).tolist(),max=a.max(0).tolist())
        J['accessors'].append(e);return len(J['accessors'])-1
    def tex(im,n):
        J['images'].append({'name':n,'mimeType':'image/png','bufferView':view(model.png(im.convert('RGB')))});J['textures'].append({'source':len(J['images'])-1,'sampler':0});return len(J['textures'])-1
    for m in J['meshes']:
        if m['name']=='Body.baked':
            q=[x for x in m['primitives'] if 'Body_00_SKIN' in names[x['material']] and not names[x['material']].startswith('Cialo')]
            p=g.array(q[0]['attributes']['POSITION']);t=g.array(q[0]['indices']).reshape(-1,3);c=p[t].mean(1)
            t=t[(c[:,1]>1.34)&(abs(c[:,0])<.2)].astype('<u4').ravel();q[0]['indices']=acc(t,'SCALAR');m['primitives']=q
    i=next(k for k,m in enumerate(J['meshes']) if m['name']=='Cialo.baked')
    if body:
        b=body[0]
        import os,wariant
        nn,bez=wariant.daj(b,os.environ.get('WAR',''))
        co=tex(b.image,'c');sh=tex(b.shade,'m')
        J['materials'].append({'name':b.name,'doubleSided':bool(b.two),'pbrMetallicRoughness':{'baseColorTexture':{'index':co},'metallicFactor':0.,'roughnessFactor':.9},'occlusionTexture':{'index':sh}})
        J['extensions']['VRM']['materialProperties'].append({**J['extensions']['VRM']['materialProperties'][0],'name':b.name})
        J['meshes'][i]['primitives'][0].update(material=len(J['materials'])-1,attributes={'POSITION':acc(b.p.astype('<f4'),'VEC3',True),'NORMAL':acc(nn.astype('<f4'),'VEC3'),'TEXCOORD_0':acc(b.uv.astype('<f4'),'VEC2'),'JOINTS_0':acc(b.j.astype('<u2'),'VEC4'),'WEIGHTS_0':acc((b.w/b.w.sum(1,keepdims=True)).astype('<f4'),'VEC4')},indices=acc(b.t[~bez].ravel().astype('<u4'),'SCALAR'))
        if bez.any():
            J['materials'].append({**J['materials'][-1],'name':b.name+'_bez','doubleSided':True});J['extensions']['VRM']['materialProperties'].append({**J['extensions']['VRM']['materialProperties'][-1],'name':b.name+'_bez'})
            q=dict(J['meshes'][i]['primitives'][0]);q.update(material=len(J['materials'])-1,indices=acc(b.t[bez].ravel().astype('<u4'),'SCALAR'));J['meshes'][i]['primitives'].append(q)
    b=next(k for k,n in enumerate(J['nodes']) if 'mesh' in n and J['meshes'][n['mesh']]['name']=='Body.baked')
    J['nodes'].append({**J['nodes'][b],'name':'Cialo','mesh':i});k=len(J['nodes'])-1;up=[x for x in J['nodes'] if b in x.get('children',[])]
    (up[0]['children'] if up else J['scenes'][0]['nodes']).append(k);J['buffers'][0]['byteLength']=len(B);open(out,'wb').write(glb.pack(J,bytes(B)))
if __name__=='__main__':
    W='/root/wzor-seki/e14a2/'
    if sys.argv[1]=='przed': strona('przed.vrm',W+'pod-przed.vrm',None)
    elif sys.argv[1]=='po': strona('przed.vrm',W+'pod-po.vrm',pickle.load(open('cialo.pkl','rb')))
    else: strona(sys.argv[1],sys.argv[2],None)
