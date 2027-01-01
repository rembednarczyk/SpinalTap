import sys;src=open('/root/wzor-seki/wejscie/hebi/kam.py').read().split("if __name__")[0];exec(src)
S=sys.argv[1];ims=[]
KOL['torso']=(150,120,190)
for f in('przed-stoi','nowe-stoi'):
    D=json.load(open('/root/wzor-seki/wejscie/hebi/'+f+'.json'));im,z,who=rys(D['M'],.5,1.5,1.35,1.15);ims.append(im)
Image.fromarray(np.hstack(ims).clip(0,255).astype('uint8')).save(S+'/fr.png')
