from PIL import Image, ImageDraw, ImageFont
from pathlib import Path as P
D=P('renders/Veyron')
def font(s,serif=False):return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVu'+('Serif' if serif else 'Sans')+'.ttf',s)
for shot in ['card','front']:
 im=Image.open(D/'original'/f'{shot}.jpg')
 w,h=im.size
 g=Image.new('RGB',(2*w+1,h+132),'#10161f')
 d=ImageDraw.Draw(g)
 d.text((41,29),'GREENTD     /     B6     •     ВЕЙРОН',font=font(19),fill='#cba666')
 d.text((2*w-41,29),'ИССЛЕДОВАНИЕ ОБРАЗА     /     01',font=font(17),anchor='ra',fill='#93b8c8')
 for x,title,img in [(0,'Игровая модель',im),(w+1,'Падший король   /   Демо',Image.open(D/'demo'/f'{shot}.jpg'))]:
  g.paste(img,(x,72))
  d.text((x+w/2,h+100),title,anchor='mm',font=font(29,True),fill='#f0dcb3')
 d.line((w,72,w,h+72),fill='#806336')
 d.line((0,71,2*w,71),fill='#806336')
 g.save(D/f'comparison-{shot}.jpg',quality=94,subsampling=0)
