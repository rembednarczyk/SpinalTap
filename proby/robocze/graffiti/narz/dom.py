import sys;sys.path.insert(0,'/home/user/SpinalTap/.claude/worktrees/graffiti/tools/graffiti')
import graffiti as g
from PIL import Image
if __name__=='__main__':
  from concurrent.futures import ProcessPoolExecutor
  n=['remur','nana','akira','karp']
  with ProcessPoolExecutor(2) as p: o=dict(zip(n,p.map(g.rysuj,n)))
  out=Image.new('RGB',(1680,900),'#4a4048')
  for k,q in zip(n,((0,0),(840,0),(0,440),(840,440))):
    im=Image.fromarray(o[k]);print(k,im.size,round(im.width/im.height,3),g.jasnosc(o[k]));out.paste(im,q,im.split()[3])
  out.save('/tmp/claude-0/s/999399459739/scratchpad/graffiti/dom-po.png')
