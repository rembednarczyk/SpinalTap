src=open('bark.py').read().split("    print('==',f")[0]
src+='''
    from collections import defaultdict
    for mi,m in enumerate(g['meshes']):
        node=[n for n in g['nodes'] if n.get('mesh')==mi]
        for p in m['primitives']:
            n=g['materials'][p['material']]['name']
            if not('Tops' in n or 'Onepi' in n): continue
            sk=g['skins'][node[0]['skin']]; nm=[g['nodes'][j]['name'] for j in sk['joints']]
            A=p['attributes']; pos=acc(A['POSITION']); J=acc(A['JOINTS_0']); W=acc(A['WEIGHTS_0']); ix=acc(p['indices']).reshape(-1,3); G=defaultdict(list)
            for v in np.unique(ix): G[tuple(np.round(pos[v],4))].append(v)
            bad=0; ex=[]
            for k,vs in G.items():
                d=[defaultdict(float) for _ in vs]
                for q,v in zip(d,vs):
                    for a,b in zip(J[v],W[v]): q[nm[int(a)]]+=float(b)
                if len(vs)>1:
                    e=max(abs(d[0][z]-q[z]) for q in d[1:] for z in set(d[0])|set(q))
                    if e>.02: bad+=1; ex.append((round(e,2),k,[{z.replace('J_Bip_',''):round(x,2) for z,x in q.items() if x>.01} for q in d]))
            print(f,n,'wierzcholkow',len(G),'szew z innymi wagami',bad)
            for e in sorted(ex,key=lambda x:-x[0])[:14]: print('  ',e[0],[round(float(c),3) for c in e[1]],e[2])
            # trojkaty tyl barku i krawedzie jednostronne
            C=defaultdict(int)
            for t in ix:
                kk=[tuple(np.round(pos[v],4)) for v in t]
                for i in range(3): C[tuple(sorted((kk[i],kk[(i+1)%3])))]+=1
            print('  krawedzie jednostronne',[ (np.round(np.mean(e,0),3).tolist()) for e,c in C.items() if c==1 and e[0][1]>1.25][:30])
            if 'TEXCOORD_0' in A and f=='kurosawa':
                uv=acc(A['TEXCOORD_0']); mt=g['materials'][p['material']]; print(mt.get('alphaCutoff'),mt['pbrMetallicRoughness'].get('baseColorTexture')); tx=g['textures'][mt['pbrMetallicRoughness']['baseColorTexture']['index']]; im=g['images'][tx['source']]; bv=g['bufferViews'][im['bufferView']]; open('top.png','wb').write(bn[bv.get('byteOffset',0):][:bv['byteLength']])
                from PIL import Image
                a=np.asarray(Image.open('top.png').convert('RGBA'))[...,3]; print(a.shape,'przezroczyste',(a<128).mean())
                for t in ix:
                    c=pos[t].mean(0)
                    if abs(abs(c[0])-.147)<.07 and c[1]>1.28 and c[2]>0:
                        s=[a[int(np.clip(u[1]%1*a.shape[0],0,a.shape[0]-1)),int(np.clip(u[0]%1*a.shape[1],0,a.shape[1]-1))] for u in [uv[t].T@np.array(w) for w in ([.34,.33,.33],[.8,.1,.1],[.1,.8,.1],[.1,.1,.8])]]
                        if min(s)<128: print('   dziura w teksturze',c.round(3),s)
'''
exec(src)
