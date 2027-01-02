import json,glob,os,sys,numpy as np
# por.py <kat a> <kat b>: największa różnica położeń (mm) dłoni, łokcia, broni między dwoma śladami
m={}
for f in sorted(glob.glob(sys.argv[1]+'/*.json')):
    n=os.path.basename(f)
    for k in sys.argv[2:]:
        if not os.path.exists(k+'/'+n): continue
        a=json.load(open(f))['out'];b=json.load(open(k+'/'+n))['out']; d={}
        for x,y in zip(a,b):
            for q in('ha','el','hl'):
                if q in x and q in y: d[q]=max(d.get(q,(0,0)),(1000*np.linalg.norm(np.array(x[q])-np.array(y[q])),x['i']))
            for q in('model','long','stowedMelee','hip','back'):
                if q in x and q in y and x[q]['on'] and y[q]['on']: d['bron']=max(d.get('bron',(0,0)),(1000*np.linalg.norm(np.array(x[q]['at'])-np.array(y[q]['at'])),x['i']))
        print('%-28s'%n[:-5],k,' '.join('%s %.0fmm@%d'%(q,*v) for q,v in d.items()))
