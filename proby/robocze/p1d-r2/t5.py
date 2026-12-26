from sim import *
i,o=load('../v-p1d1/out/b-ulica'); a=i[...,:3]/255.
rows=[a]
for L in (None,(.12,.25),(.2,.4)): rows.append(brush(i,line=L)[0])
save('out/line.png',*rows)
for (x,y,w,h),n in (((0,430,640,250),'bruk'),((500,150,400,200),'sciana')):
    r=Image.new('RGB',(w*2,h*2*2))
    for k,q in enumerate(rows):
        z=Image.fromarray((np.clip(q[y:y+h,x:x+w]*1.6,0,1)*255).astype(np.uint8)); r.paste(z,((k%2)*w,(k//2)*h))
    r.resize((r.width*(1 if n=='bruk' else 2),(r.height//2 if n!='x' else 0)*(1 if n=='bruk' else 2)))
    r=r.crop((0,0,2*w,2*h)); r=r.resize((r.width*3//2,r.height*3//2),0); r.save(f'out/line-{n}.png')
