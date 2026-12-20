import sys,glob
from PIL import Image,ImageDraw
d=sys.argv[1]; out=sys.argv[2]; cols=int(sys.argv[3]) if len(sys.argv)>3 else 4
fs=sorted(glob.glob(d+'/t*.png')); ims=[Image.open(f).convert('RGB') for f in fs]
if sys.argv[4:]: ims=ims[:int(sys.argv[4])]; fs=fs[:int(sys.argv[4])]
w=360; h=int(ims[0].height*w/ims[0].width); rows=(len(ims)+cols-1)//cols; sh=Image.new('RGB',(w*cols,h*rows))
for k,(im,f) in enumerate(zip(ims,fs)):
  im=im.resize((w,h)); ImageDraw.Draw(im).text((6,6),f.split('/')[-1][1:-4],fill=(255,255,0)); sh.paste(im,((k%cols)*w,(k//cols)*h))
sh.save(out,quality=85)
