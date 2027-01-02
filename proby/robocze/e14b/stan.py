"""Stan generatora tuż przed scaleniem materiałów: figure, field, body."""
import sys,os,pickle
SEKI='/home/user/SpinalTap/.claude/worktrees/e14b/tools/blender/characters/seki';sys.path.insert(0,SEKI)
import model,importlib.util as iu
sp=iu.spec_from_file_location("sb",SEKI+"/build.py");build=iu.module_from_spec(sp);sp.loader.exec_module(build);import wholebody,merged
real=wholebody.made
def keep(fig,field,base):
    b=real(fig,field,base);pickle.dump((fig.__dict__,field.at,b),open('stan.pkl','wb'));return b
wholebody.made=keep;sys.argv=['b','--out','dzis.vrm'];build.main()
