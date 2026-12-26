import sys
from PIL import Image
a=Image.open('out/ark6.png').crop((760,0,3040,1284)); a.save('out/cut.png')
