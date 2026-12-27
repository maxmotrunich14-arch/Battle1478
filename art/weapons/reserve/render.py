from PIL import Image,ImageDraw,ImageFilter
from pathlib import Path
import json,math

root=Path(__file__).parent
sheet=Image.new('RGB',(8*160,6*160),'#101323')
catalog={}
ink='#111021'
gold='#ffca65'
wood='#995139'
white='#fff4d1'
sets=[
 ('spear','Пика стража|Костяной трезубец|Багряный гарпун|Глефа ветра|Солнечное копьё|Лунная вилка|Крыло дракона|Острога глубин'),
 ('bow','Лук дозорного|Тисовый лук|Рога охоты|Лук следопыта|Золотая дуга|Лук затмения|Пламенный изгиб|Морской лук'),
 ('staff','Жезл льда|Посох друида|Око бездны|Посох змея|Скипетр зари|Лунный посох|Факел мага|Жезл прилива'),
 ('book','Кодекс зимы|Книга духов|Кровавый договор|Травник|Псалтырь света|Гримуар ночи|Книга пепла|Атлас звёзд'),
 ('sword','Иней|Костяной тесак|Клык вампира|Изумрудная сабля|Клинок короны|Ночной стилет|Меч вулкана|Рапира бурь'),
 ('axe','Северный топор|Молот предков|Секира палача|Серп лесника|Клевец солнца|Коса теней|Кузнечный молот|Якорь глубин')]
palettes=['4367ad 82d7ff','8e654b ecd29e','942340 ff5162','197052 69f7ab','bb671d ffda65','6534aa d78aff','b5341e ff8a39','19668f 36f3ea']
for row,(kind,names) in enumerate(sets):
 for i,name in enumerate(names.split('|')):
  key=f'{kind}{i+1:02}'
  dark,light=['#'+v for v in palettes[i].split()]
  im=Image.new('RGBA',(48,48))
  d=ImageDraw.Draw(im)
  def line(p,c,w=1):d.line(p,c,w)
  def poly(p,c):d.polygon(p,c)
  def gem(x,y,r):
   poly([(x,y-r),(x+r,y),(x,y+r),(x-r,y)],light)
   poly([(x,y),(x+r,y),(x,y+r)],dark)
   line([(x-1,y-1),(x,y-2)],white)
  def shaft():
   line([(7,41),(34,14)],wood,4)
   line([(6,40),(33,13)],gold)
   for x in [7,11,14,17,26,29]:
    line([(x-2,46-x),(x+2,50-x)],dark,2)
    line([(x-2,45-x),(x+2,49-x)],light)
   gem(6,42,3)
  if kind=='bow':
   pts=[(6,6),(15,5+i%3),(23+i%4,9),(29+i%3,14),(33,15),(34,19-i%3),(39,25-i%4),(43-i%3,33),(42,42)]
   line([(6,6),(42,42)],'#cfdce9')
   line(pts,dark,6);line(pts,light,3);line(pts,white)
   for x,y in pts[1:4]:
    if (x+y+i)%3==0 or i in (2,5,6):
     for m,n in [(x,y),(48-y,48-x)]:
      poly([(m-3,n),(m+4+i%3,n-6),(m+2,n+2)],dark)
      line([(m,n),(m+4+i%3,n-6)],light)
   line([(29,13),(35,19)],wood,5)
   for x in [30,32,34]:line([(x-2,x-14),(x+2,x-18)],gold)
   gem(7,6,3);gem(42,41,3)
  elif kind=='book':
   poly([(8,10),(33,5),(40,9),(40,37),(14,43),(8,39)],dark)
   poly([(10,36),(37,30),(39,37),(13,42),(10,40)],'#cb986e')
   for y in (37,39,41):line([(13,y),(38,y-5)],white)
   poly([(8,10),(34,5),(38,33),(11,38)],light)
   poly([(12,12),(32,8),(35,31),(14,35)],dark)
   line([(10,11),(13,37)],wood,4)
   for y in [13,17,31,35]:line([(9,y),(15,y-1)],gold,2)
   for x,y in [(16,13),(31,10),(18,32),(33,29)]:gem(x,y,2)
   d.ellipse((17,14,32,29),ink,light)
   for j in range(i+3):
    a=math.tau*j/(i+3)
    line([(24,21),(round(24+7*math.cos(a)),round(21+7*math.sin(a)))],gold)
   gem(24,21,4)
   poly([(24,39),(30,38),(30,46),(27,43),(24,46)],light)
  else:
   shaft()
   if kind=='staff':
    d.arc((21,3,44,26),25+i*20,310+i*20,gold,3)
    for j in range(3+i%4):
     a=math.tau*j/(3+i%4)+i
     gem(round(33+11*math.cos(a)),round(14+11*math.sin(a)),2+i%2)
    gem(33,14,6+i%3)
    line([(29,19),(24,24)],light,3)
   elif kind=='axe':
    if i in (1,4,6):
     poly([(18,7),(25,2),(45,22),(40,29),(36,28),(17,10)],dark)
     line([(19,7),(25,3),(44,22)],light,3)
     for x in (21,24,36,39):line([(x,x-10),(x+5,x-15)],gold,2)
    else:
     for side in ([1,-1] if i in (2,7) else [1]):
      def flip(x,y):return (x,y) if side==1 else (48-y,48-x)
      p=[flip(x,y) for x,y in [(30,18),(36,10),(42,13),(45,9),(44,22),(38,29),(28-i,31+i),(36,22)]]
      poly(p,dark);line(p[3:7],light,4);line(p[3:7],white)
    gem(32,16,5)
   else:
    x=15 if kind=='sword' else 29
    w=3+i%4
    poly([(x-w,48-x-w),(40-i%3,5),(45,3),(43,9+i%4),(x+w,48-x+w),(x,51-x)],dark)
    poly([(x-w,48-x-w),(45,3),(x,48-x)],light)
    line([(x-w,48-x-w),(45,3)],white)
    if kind=='spear' and i%3:
     for s in ([1,-1] if i%3==1 else [1]):
      line([(28,20),(28+7*s,20+7*s),(37+7*s,11+7*s)],light,3)
      line([(28+7*s,20+7*s),(37+7*s,11+7*s)],white)
    if kind=='sword':
     line([(5,27),(8,26),(22,40),(21,43)],gold,3)
     line([(8,25),(22,39)],white)
     for n in range(i%4):gem(22+4*n,26-4*n,2)
    gem(x,48-x,4)
  base=Image.new('RGBA',im.size,ink)
  base.putalpha(im.getchannel('A').filter(ImageFilter.MaxFilter(3)))
  base.alpha_composite(im)
  base.save(root/(key+'.png'))
  x,y=i*160,row*160
  ImageDraw.Draw(sheet).rounded_rectangle((x+3,y+3,x+156,y+156),12,'#222639',dark,2)
  icon=base.resize((144,144),Image.Resampling.NEAREST)
  sheet.paste(icon,(x+8,y+8),icon)
  attack=dict(mode='melee',shape='cone',visual='sword',halfAngle=.7+i*.09)
  if kind=='spear':attack=dict(mode='melee',shape='line',visual='spear',width=12+i)
  if kind=='bow':attack=dict(mode='projectile',shape='projectile',visual='bow',projectile=dict(visual='arrow',speed=740+40*i,pierce=1+i//3,minCharge=.5,spread=.25-.02*i,fullChargeSpread=.25))
  if kind in ('staff','book'):
   attack=dict(mode='melee',shape='circle',visual='aura')
   if kind=='book':attack['effects']=[dict(type='heal',perTarget=1,maxTotal=2+i//2)]
  catalog[key]=dict(name=name,sprite=key+'.png',color=light,damage=[3+i//2,5+i],duration=round([.6,1.4,1.2,1.6,.45,.8][row]+.05*i,2),reach=[210,740,260,200,115,140][row]+i*8,tags=[['melee','physical','piercing'],['ranged','physical','projectile'],['magic','area'],['magic','area','healing'],['melee','physical','area'],['melee','physical','area']][row],attack=attack)
sheet.save(root/'preview.png')
(root/'catalog.json').write_text(json.dumps(catalog,ensure_ascii=False,indent=2),encoding='utf8')
