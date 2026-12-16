from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
p=Path('renders/Aurex')
def face(n,style='Serif'):return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVu'+style+'.ttf',n)
im=Image.new('RGB',(1801,812),'#0b1017');d=ImageDraw.Draw(im)
d.text((45,26),'Аурекс',font=face(44),fill='#f8d187')
d.text((248,43),'ЗОЛОТОЙ ХРАНИТЕЛЬ',font=face(22,'Sans'),fill='#d5bd94')
d.text((1750,54),'GREENTD    /    B7      •      35-я волна',anchor='rm',font=face(22,'Sans'),fill='#e4c893')
for x,folder,name in [(0,'original','Игровая модель'),(901,'demo','Демо по концепту')]:
 im.paste(Image.open(p/folder/'card.jpg'),(x,94))
 d.text((x+450,771),name,anchor='mm',font=face(32),fill='#f2d8a6')
d.line((0,93,1800,93),fill='#8d714d');d.line((900,94,900,734),fill='#927b51')
im.save(p/'comparison.jpg',quality=94)
