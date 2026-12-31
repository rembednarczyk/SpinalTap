import numpy as np
from ren import render,load
from PIL import Image
rows=[]
for sp in range(5):
    row=[]
    for w in range(3):
        for yaw in (0,1.05,2.1,3.7):
          for k in (('mid','far') if yaw in(0,2.1) else ('far',)):
            row.append(render(*load(f'{k}-{sp}-{w}'),yaw,0.075,(-4.3,4.3,-0.3,12)))
    rows.append(np.hstack(row))
Image.fromarray(np.vstack(rows)).save('trees.png')
# from 170 m: 1080p fov ~ 50deg vertical => 0.147 m/px; supersampled
rows=[]
for sp in range(5):
    row=[]
    for w in range(3):
      for yaw in (0,1.57):
        for k in ('mid','far'):
          im=Image.fromarray(render(*load(f'{k}-{sp}-{w}'),yaw,0.0367,(-5.1,5.1,-0.3,12)))
          im=im.resize((im.width//4,im.height//4),Image.BOX); row.append(np.array(im.resize((im.width*2,im.height*2),Image.NEAREST)))
    rows.append(np.hstack(row))
Image.fromarray(np.vstack(rows)).save('far170.png')
