import sys,os,tempfile
T='/home/user/SpinalTap/.claude/worktrees/gen-fartuch/tools/blender/garments/test'; sys.path.insert(0,T)
import test_garments as tg
gc=tg.gc; D='/tmp/claude-0/s/999399459739/scratchpad/e3f3/mori/'
os.environ['SEKI_POZY_SIAD']='1'
fs=[D+f+'.vrm' for f in ('n5','fl.4','fl.1','fl.4-0.0185','fl.1-0.0185','fl.4-0.022','fl.1-0.022')]
with tempfile.TemporaryDirectory() as t:
    P=tg.in_clips(fs,t)
    for f in fs: print(os.path.basename(f),[r for r in gc.widest(gc.Ubrany(f),P[f],tg.LOOKED) if 'brzeg' in r[1]])
