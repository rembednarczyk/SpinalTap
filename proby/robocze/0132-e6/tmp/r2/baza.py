import sys, os, tempfile
T, out = sys.argv[1], sys.argv[2]
G, C = T+'/tools/blender/garments', T+'/tools/blender/characters'
sys.path[:0] = [G+'/test', G, C, C+'/test']
import test_garments as t, garmentcheck as gc, bodies
bodies.ROOT = '/home/user/SpinalTap/.claude/worktrees/mori-atlas'
os.environ['SEKI_POZY_SIAD'] = '1'
os.makedirs(out, exist_ok=True)
ps = {n: f'{out}/{n}.vrm' for n in ('oyaji', 'tlum-tega')}
import inspect; src = inspect.getsource(t.Built.setUpClass)
print(src)
for n, p in ps.items(): t.run(t.order(n, p))
poses = bodies.in_clips(list(ps.values()), out)
for n, p in ps.items():
    rows, _ = gc.report(p, poses[p])
    for r in rows:
        if r[3] > .3: print(n, r, flush=True)
