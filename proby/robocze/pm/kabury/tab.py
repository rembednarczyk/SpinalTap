import sys,json
N=['idle0','idle1','idle2','idle3','idle4','chod','bieg','kuc','cel','ranny']; i=0
for l in open(sys.argv[1]):
    l=l.strip()
    if l.startswith('{'):
        r=json.loads(l); print(' ',N[i%10].ljust(6),'dense',r['dense'],'najdl',r['longest'],'tr',r['tris'],'szer',r['width'],'gap',r['gap']['min'],r['gap']['max'],'| bron',r['gun'],'| ostrze',r['sheath'],'| kab',r['pist'],'| nisko',len(r['low']),r['low'][:9]); i+=1
    else: print(l[:60]); i=0
