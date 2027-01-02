import json,subprocess,os
B={"off":.24,"into":.34,"ahead":1,"reach":{"to":[[.04,.62],[0,.99],[.01,1]],"bow":[.29,-.07,-.56],"elbow":[[.87,-.49,.07]]},"grip":{"elbow":[.56,-.78,-.29]},"carry":{"to":[[0,.7],[0,.3],[.12,.6]],"bow":[.6,.02,-.41],"elbow":[[.41,-.85,-.32]]},"turns":[[[.25,-.53,.81],[-.81,.3,-.51]]]}
for off,bx,bz in((.24,.29,-.56),(.24,.4,-.56),(.2,.4,-.5),(.2,.5,-.45),(.3,.5,-.5)):
    w=json.loads(json.dumps(B)); w['off']=off; w['reach']['bow'][0]=bx; w['reach']['bow'][2]=bz; json.dump(w,open('wb.json','w')); print(off,bx,bz)
    o=subprocess.run('node h/out/main.mjs t6 "seki-karabin-stoi|kurtka-karabin|pol-karabin-stoi"',shell=True,env={**os.environ,'WAYTRY':'back:wb.json'},capture_output=True,text=True).stdout; print('\n'.join(l[:230] for l in o.split('\n')[2:]))
