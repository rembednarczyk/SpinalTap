import sys,os,pickle,time
SEKI='/home/user/SpinalTap/.claude/worktrees/e14a/tools/blender/characters/seki';sys.path.insert(0,SEKI)
import model
C='stan.pkl'
if not os.path.exists(C):
    import importlib.util as iu;sp=iu.spec_from_file_location("sb",SEKI+"/build.py");build=iu.module_from_spec(sp);sp.loader.exec_module(build);import wholebody
    class Stop(Exception):pass
    def grab(fig,field):
        import types
        pickle.dump((fig.parts,fig.names,fig.joints,fig.at,fig.up,field.at),open(C,'wb'));raise Stop
    wholebody.made=grab;sys.argv=['b','--out','/dev/null']
    try: build.main()
    except Stop: pass
    print('stan zapisany');sys.exit()
import faulthandler;faulthandler.dump_traceback_later(45,exit=True)
import wholebody,shape,cProfile,pstats
f=object.__new__(model.Figure);f.parts,f.names,f.joints,f.at,f.up,at=pickle.load(open(C,'rb'))
d=object.__new__(shape.Field);d.at=at;S=shape
d.f={k:S.curve(v) for k,v in {'leg':S.LEG_OUT,'tw':S.TRUNK_WIDE,'td':S.TRUNK_DEEP,'nw':S.NECK_WIDE,'nd':S.NECK_DEEP,'lw':S.LEG_WIDE,'ld':S.LEG_DEEP}.items()}
t=time.time();pr=cProfile.Profile();pr.enable();b=wholebody.made(f,d);pr.disable();print('czas',time.time()-t)
if '--prof' in sys.argv: pstats.Stats(pr).sort_stats('cumtime').print_stats(14)
pickle.dump(b,open('cialo.pkl','wb'))
for q in b: print(q.name,len(q.t),len(q.p),q.extras)
