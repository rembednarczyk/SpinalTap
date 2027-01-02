"""Stan tuż przed szafą: figura po scaleniu i wypaleniu, granice części."""
import sys,pickle
SEKI='/home/user/SpinalTap/.claude/worktrees/e14b/tools/blender/characters/seki';sys.path.insert(0,SEKI)
import model,importlib.util as iu
sp=iu.spec_from_file_location("sb",SEKI+"/build.py");build=iu.module_from_spec(sp);sp.loader.exec_module(build);import wardrobe
class Stop(Exception):pass
def keep(fig,runs): pickle.dump((fig.__dict__,runs),open('stan2.pkl','wb'));raise Stop
wardrobe.made=keep;sys.argv=['b','--out','x.vrm']
try: build.main()
except Stop: print('zapisany')
