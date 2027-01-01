import glob,re
def p(s):
    a=s.count('setCameraMode("FPP");'); 
    s=s.replace('setCameraMode("FPP");','setCameraMode("FPP"); renderer.playEffect({ kind: "weapon", entityId: ids[0], drawn: false, instant: true });',1)
    i=s.index('const keep = new Set(s.keep)')
    s=s[:i]+'''const looks = s.cues.filter((c) => c.look);
    if (from === 0 && looks.length) {
      const calm = async () => { for (let i = 0; i < 30; i++) { s.figs.forEach((f, k) => renderer.updateTransform(ids[k], tr(f))); renderer.frame(1 / 30); await nap(15); } };
      for (const look of [looks[0].look, null]) { s.figs.forEach((f, k) => renderer.setAppearance(ids[k], look ?? f.look)); await calm(); await until("bron", () => renderer.stats.modelsLoading + renderer.stats.garmentsLoading === 0); await calm(); }
    }
    '''+s[i:]
    return re.sub(r'(aiming = !!aims)',r'if (looks.length) await nap(4);\n      \1',s,count=1)
for f in glob.glob('strona-*/assets/main*.js'):
    if 'stara' in f: continue
    try: t=p(open(f).read())
    except ValueError as e: print('nie',f,e); continue
    open(f,'w').write(t); print('ok',f)
s=p(open('page/main.ts').read()); s=s.replace('const looks = s.cues.filter((c) => c.look)','const looks = s.cues.filter((c: any) => c.look) as any[]').replace('ids[k], tr(f))','ids[k]!, tr(f) as never)').replace('setAppearance(ids[k], look ?? f.look)','setAppearance(ids[k]!, (look ?? f.look) as never)').replace('entityId: ids[0], drawn: false, instant: true }','entityId: ids[0], drawn: false, instant: true } as never')
open('page/main.ts','w').write(s)
