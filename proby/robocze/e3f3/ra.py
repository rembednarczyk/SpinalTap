import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/e3f3')
from lib import *
import wzor, drape
who,sheet,card=wzor.worn(G+'/../characters/chars/mori/karta.json',D+'/mori/glowa.vrm')
import pickle; pickle.dump((sheet,card,who.legs,who.legs_t,who.cut.trousers_w,who.s.at,who.names),open(D+'/who.pkl','wb'))
