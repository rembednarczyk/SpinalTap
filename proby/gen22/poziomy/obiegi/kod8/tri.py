import sys,io,contextlib; sys.dont_write_bytecode=True
D='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/'
with contextlib.redirect_stdout(io.StringIO()): exec(open(D+'poziomy/promienie.py').read())
sys.path.insert(0,D+'modyfikacje'); import czesci
B={}
for k,i in nm.items():
    if k and k.startswith('J_Bip_L'): q=W(i)[:3,3]; B[k]=np.array([-q[0],q[2],q[1]])
th=np.arange(24)*2*np.pi/24; c=B['J_Bip_L_UpperArm']; ring=c+np.c_[0*th,.045*np.cos(th),.045*np.sin(th)]
m=czesci.ramie(B,(c,np.array([1.,0,0]),ring)); print('trojkaty ramienia z proby modyfikacje',m.tris())
