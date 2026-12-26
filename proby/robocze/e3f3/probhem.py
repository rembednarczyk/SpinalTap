import sys
T='/home/user/SpinalTap/.claude/worktrees/gen-fartuch/tools/blender/garments/test'; sys.path.insert(0,T)
import test_chains as tc
for f in sys.argv[1:]:
    t=tc.Files('test_the_hem_turned_in_lies_close_behind_the_sheet_where_it_folds_over_a_thigh'); tc.Files.body={tc.garmentbuild.CHAINS: tc.gc.Ubrany('/tmp/claude-0/s/999399459739/scratchpad/e3f3/mori/'+f+'.vrm')}
    try: getattr(t,t._testMethodName)(); print(f,'OK')
    except AssertionError as e: print(f,'FAIL',str(e)[:300])
