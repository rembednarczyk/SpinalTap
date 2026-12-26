from sim import *
for n in ('../v-p1d1/out/b-ulica','../v-p1d1/out/c-fpp','../v-p1d1/out/e-para','../v-p1d1/out/c-wrog'):
    i,o=load(n)
    try: f=np.array(Image.open(n+'.png').convert('RGB'))/255.
    except Exception: continue
    g=grade(o[...,:3]/255.); a=o[...,:3]/255.
    print(n,'|png-out| med',np.median(abs(f-a)).round(4),'|png-grade|',np.median(abs(f-g)).round(4), 'lum', (f@L7).mean().round(3),(a@L7).mean().round(3),(g@L7).mean().round(3))
