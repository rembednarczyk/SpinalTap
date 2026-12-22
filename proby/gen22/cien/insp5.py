import sys;sys.dont_write_bytecode=True;sys.path.insert(0,'glowaB')
import vrmio;from PIL import Image
v=vrmio.V('/home/user/SpinalTap/packages/app/public/models/kaito.vrm');S=Image.new('RGB',(900,300),(0,90,0))
for k,n in enumerate(('EyeIris','Hair_00_HAIR_01','Face_00_SKIN')):
  im=v.img(v.tex(v.mat(n))).resize((300,300));S.paste(im,(k*300,0),im);print(n,im.size)
S.save('obrazy/_.png')
