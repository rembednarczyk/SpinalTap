import sys; sys.path.insert(0,__file__.rsplit('/',1)[0]); from bl import *
bpy.ops.wm.read_factory_settings(use_empty=True); w=sys.argv[sys.argv.index('--')+1]; ob,m=wczytaj(f'{H}/g/{w}.npz'); s=scena(); slonce(2.6,55,-35)
g=np.array(m['glowa']); sr=(g+np.array(m['S'])+np.array(m['W'])+np.array(m['pas']))/4
sr=np.array(m['glowa'])*.45+(np.array(m['S'])+np.array(m['W'])+np.array(m['pas']))*.55/3
V={'orto':((sr[0]+.1,sr[1],6),sr+[.1,0,0],200),'przod':((sr[0],sr[1]+.1,4),sr,110),'dol':((sr[0]-.2,sr[1]-2.6,3.2),sr,110),'bok':((3.4,sr[1]-1.2,2.2),sr,110),'twarz':((g[0]-.1,g[1]-.55,g[2]+1.0),g,95)}
for n in sys.argv[sys.argv.index('--')+2:] or V: kam(*V[n]); s.render.filepath=f'{H}/g/{w}-{n}.png'; bpy.ops.render.render(write_still=True)
