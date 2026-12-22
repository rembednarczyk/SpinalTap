from A import *
t0=time.time()
ps=[p for p in ganger(skin='#cf9f7e',hair='#8a8a8c') if 'Lash' not in p.name and 'lash' not in p.name]
for p in ps:
    if 'Tops' in p.name: continue
    P0=p.P.copy();p.P=deform(P0).astype(np.float32);p.P=smirk(p.P,P0).astype(np.float32);p.N=normals(p.P,p.T)
sheet([render(ps,y,size=480) for y in(0,35,90)],3,D+'A_obieg1.png',['A obieg 1: sama siatka','','']);print(time.time()-t0)
