import sys,os,tempfile
T='/home/user/SpinalTap/.claude/worktrees/gen-fartuch/tools/blender/garments/test'; sys.path.insert(0,T)
import test_garments as tg
gc=tg.gc; D='/tmp/claude-0/s/999399459739/scratchpad/e3f3/mori/'
os.environ['SEKI_POZY_SIAD']='1'
fs=[D+f+'.vrm' for f in ('q0.0185','q0.019','q0.0195','n5','q0.0205','q0.021')]
with tempfile.TemporaryDirectory() as t:
    P=tg.in_clips(fs,t)
    for f in fs: print(os.path.basename(f),[r for r in gc.widest(gc.Ubrany(f),P[f],tg.LOOKED)])
