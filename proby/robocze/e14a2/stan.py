import sys,pickle,time
SEKI='/home/user/SpinalTap/.claude/worktrees/rysunek/tools/blender/characters/seki';sys.path.insert(0,SEKI)
import model,importlib.util as iu
sp=iu.spec_from_file_location("sb",SEKI+"/build.py");build=iu.module_from_spec(sp);sp.loader.exec_module(build);import wholebody
real=wholebody.painted
def keep(figure,*a):
    pickle.dump((figure.__dict__,a),open('stan.pkl','wb'));return real(figure,*a)
wholebody.painted=keep;sys.argv=['b','--out','przed.vrm'];t=time.time();build.main();print(time.time()-t)
