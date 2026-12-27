import glob,sys,re
for d in sys.argv[1:]:
    f=[x for x in glob.glob(d+'/assets/src-*.js') if '.worn.set(n,a),this.onMeshes' in open(x).read()][0]; s=open(f).read()
    def z(a,b):
        global s
        assert s.count(a)==1,(a,s.count(a)); s=s.replace(a,b)
    z('t.worn.set(n,a),this.onMeshes','t.worn.set(n,a),(globalThis.__kurtka??=[]).push([performance.now(),a.mesh.name,a.mesh.skeleton?1:0]),this.onMeshes')
    z('takeKit(e){let{','takeKit(e){(globalThis.__kit??=[]).push(["kit",Math.round(performance.now())]);let{')
    s,n=re.subn(r'takeProps\(\)\{',r'takeProps(){(globalThis.__kit??=[]).push(["props",Math.round(performance.now())]);',s); assert n==1,n
    if 'r.pace=this.loading.pace' in s: z('(r.pace=this.loading.pace)','(r.pace=this.loading.pace,(globalThis.__pace??=[]).at(-1)?.[1]!==r.pace&&globalThis.__pace.push([Math.round(performance.now()),r.pace]))')
    open(f,'w').write(s); print(d,'ok')
