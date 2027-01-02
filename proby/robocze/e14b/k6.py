from PIL import Image
W='/root/wzor-seki/e14b/';g=Image.new('RGB',(1600,1150))
a=Image.open(W+'orto-cz-bluzka/orto.png').convert('RGB');k=Image.open(W+'orto-cz-kurtka/orto.png').convert('RGB')
c=lambda im,b,z,at:g.paste(im.crop(b).resize(((b[2]-b[0])*z,(b[3]-b[1])*z),0),at)
c(a,(220,250,420,310),4,(0,0));c(a,(3*640+220,250,3*640+420,310),4,(800,0))
c(a,(160,350,260,420),4,(0,250));c(a,(360,350,460,420),4,(400,250));c(k,(2*640+180,500,2*640+380,570),4,(800,250))
c(k,(220,520,420,570),4,(0,540));c(k,(3*640+220,520,3*640+420,570),4,(800,540))
for i in range(4): g.paste(a.crop((i*640+120,200,i*640+520,600)),(i*400,750))
g.save('k6.png')
