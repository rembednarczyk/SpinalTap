import json,os,subprocess,re,difflib,sys
def pp(ver,name):
    d=json.load(open(f'{ver}/{name}'))
    src=d['frag']
    defs=''.join(f'#define {x}\n' for x in d['defines']+['VERTEXCOLOR','SHADOWS'])
    src=re.sub(r'#include<[^>]*>.*','',src)
    src=re.sub(r'/\*.*?\*/',' ',src,flags=re.S); src=re.sub(r'//.*','',src)
    r=subprocess.run(['cpp','-P','-undef','-w','-nostdinc','-std=c99'],input=defs+src,capture_output=True,text=True)
    t=re.sub(r'/\*.*?\*/','',r.stdout,flags=re.S); t=re.sub(r'//.*','',t)
    if r.returncode: print(name,r.stderr[:300].strip())
    return [re.sub(r'\s+',' ',l).strip() for l in t.split('\n') if l.strip()]
if __name__=='__main__':
    for n in sorted(os.listdir('po')):
        a,b=pp('przed',n),pp('po',n)
        os.makedirs('ppo',exist_ok=True)
        for v,x in (('przed',a),('po',b)): open(f'ppo/{v}.{n}.glsl','w').write('\n'.join(x))
        df=[l for l in difflib.unified_diff(a,b,lineterm='',n=0) if l[0] in '+-' and l[:3] not in('+++','---')]
        n.startswith(('dzis','full','fel-lite')) and print(n,len(a),len(b),'diff',len(df))
        if n.startswith('dzis') and df: print('\n'.join(df)[:3000])
