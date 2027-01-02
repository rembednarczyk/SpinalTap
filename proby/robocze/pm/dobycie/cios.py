import json,glob,sys,os,numpy as np
# cios.py <kat> [wzor]: broń-dłoń (cm) w każdej klatce od przerwania, klinga-głowa/tułów (cm, + w środku)
for f in sorted(glob.glob(sys.argv[1]+'/*.json')):
    n=os.path.basename(f)[:-5]
    if len(sys.argv)>2 and sys.argv[2] not in n: continue
    r=json.load(open(f))['out']; at=int(n.split('-')[-1]); g=[];h=[];t=[];u=[];st=[];sp=[]; prev=None
    for o in r[at-2:at+26]:
        p=o.get('spad') or (o['model'] if o.get('model') and o['model']['on'] else None); w=o.get('w',{})
        g.append('%3.0f'%(100*np.linalg.norm(np.array(p['at'])-np.array(o['fist']))) if p and 'fist' in o else '  .')
        for L,k in((h,'bronGlowa'),(t,'bron'),(u,'bronUda')): L.append('%3.0f'%(100*w[k]) if k in w and w[k]>-1 else '  .')
        q=np.array(p['at']) if p else None; tip=q+.6*np.array(p['mz']) if p else None
        st.append('%3.0f'%(100*np.linalg.norm(tip-prev)) if p and prev is not None else '  .'); prev=tip
    print(n,'d',r[at-1]['d'],'\n  dlon  ',*g,'\n  glowa ',*h,'\n  tulow ',*t,'\n  uda   ',*u,'\n  czubek',*st)
