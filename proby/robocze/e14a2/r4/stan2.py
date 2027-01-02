import sys,pickle,time
SEKI='/home/user/SpinalTap/.claude/worktrees/rysunek/tools/blender/characters/seki';sys.path.insert(0,SEKI);sys.path.insert(0,SEKI+'/..')
import model;sys.path.insert(0,'.');import krzywa,shape;shape.curve=krzywa.Curve
import model,importlib.util as iu
sp=iu.spec_from_file_location("sb",SEKI+"/build.py");build=iu.module_from_spec(sp);sp.loader.exec_module(build);import wholebody
def keep(figure,field,base):
    pickle.dump((figure.__dict__,field,base),open('r4/made.pkl','wb'));raise SystemExit('zapisane')
wholebody.made=keep;sys.argv=['b','--out','r4/nic.vrm'];build.main()
