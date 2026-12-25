"""Cypress Rise · Palace courts. Run in a separate factory-startup Blender process.
Shared metre-scale modelling and pigment/assembly UV helpers from the original kit.
"""
from pathlib import Path
import bmesh
base=Path(__file__).parent
lib=(base/'masonry.py').read_text()
exec(lib[:lib.index("exec(source[source.index('def main(")])
exec(lib[lib.index('def extension('):lib.index("extension('Parlor'")])
atelier=(base/'atelier.py').read_text()
exec(atelier[atelier.index('def ell('):atelier.index('def turn(')])
M.clear()
def lathe(x,z,profile,c,n=20):
 for (y,r),(y1,r1) in zip(profile,profile[1:]):cyl(x,(y+y1)/2,z,r,y1-y,c,n,r1)
def jewel(x,y,z,r,c):
 cyl(x,y-r*.41,z,.002,r*.82,c,8,r);cyl(x,y+r*.41,z,r,r*.82,c,8,.002)
def rim(x,y,z,r,b,c,n=28):
 for i in range(n):
  a=2*pi*i/n;q=a+2*pi/n
  tube((x+r*cos(a),y,z+r*sin(a)),(x+r*cos(q),y,z+r*sin(q)),b,b,c,6)
def roundel(x,y,z,r,c,n=20):
 tube((x,y,z+.04),(x,y,z-.04),r,r,c,n)
def rotate(part,ang):
 co=M[part][0]
 co[:]=[(x*cos(ang)+y*sin(ang),-x*sin(ang)+y*cos(ang),h) for x,y,h in co]
def pillar(x,z,h):
 for y,r,t,c in [(.16,.31,.32,iron),(.39,.26,.14,gold),(.53,.22,.14,trim),(h-.46,.24,.17,gold),(h-.23,.31,.3,trim),(h-.045,.34,.09,iron)]:
  cyl(x,y,z,r,t,c,8)
 cyl(x,h/2,z,.206,h-.86,trim,12,.16)
 for j in range(6):
  a=j*pi/3;tube((x+.2*cos(a),.51,z+.2*sin(a)),(x+.16*cos(a),h-.45,z+.16*sin(a)),.022,.019,gold,5)
def arch(x,z,r,y,s=.12):
 for j in range(14):
  a=(j+.5)*pi/14
  box(x+r*cos(a),y+r*sin(a),z,2*s,r*.23,.29,trim if j%2 else stone,roll=a)
  box(x+(r+.1)*cos(a),y+(r+.1)*sin(a),z,.055,(r+.12)*.23,.36,gold,roll=a)
 box(x,y+r,z,.31,.36,.42,gold,roll=pi/4)
# A ceremonial hall with flying corner pinnacles, carved portals and a clerestory.
extension('GrandHall',7.6,6,0)
for suffix,sign in [('Front',-1),('Back',1)]:
 group('GrandHall'+suffix)
 for side in [-1,1]:
  pillar(side*3.48,2.84*sign,3.8)
  for k in range(3):box(side*(2.81+.13*k),1.92,sign*3,.054,2.8-.26*k,.15,gold)
 arch(0,sign*3.04,1.08,2.45)
group('GrandHallRoof')
for sign in [-1,1]:
 for t in [-1,1]:
  x=sign*3.41;z=t*2.6
  cyl(x,4.52,z,.44,.91,trim,10)
  cyl(x,5,z,.48,.12,gold,10);spire(x,z,5.06,.49,1.64)
 for j in range(7):
  x=(j-3)*.76
  box(x,4.15,sign*3,.28,.38,.31,iron)
  box(x,4.23,sign*3,.31,.11,.33,gold)
# A vaulted cloister intersection with true four-way openings.
def arcade(name,w,openSides):
 group(name+'Floor');variants('F',surface,w,w,0,0)
 for i,side in enumerate(['Front','Right','Back','Left']):
  key=name+side;group(key)
  z=-w/2+.16
  pillar(-w/2+.21,z,3.9)
  if openSides or i%2==0:
   for s in [-1,1]:
    x=s*(w/4+.48)
    stoneface(x,z,w*.5-2.07,3.64)
    pillar(s*1.23,z,3.82)
    lamp(x,2.02,z-.23,.84)
   arch(0,z,1.18,2.39)
   box(0,3.63,z,w-.25,.44,.32,trim)
  else:
   for j in [-1,0,1]:
    x=j*1.69
    box(x,1.94,z,1.62,3.78,.16,iron)
    for k in [-1,1]:
     box(x+.38*k,1.93,z,.66,2.8,.2,lit)
     for a in [-1,1]:box(x+.38*k,2.85,z,.032,1.05,.25,gold,roll=.62*a)
    for y in [1.1,2.3,3.42]:box(x,y,z,1.59,.07,.27,gold)
    box(x,.28,z,1.66,.56,.35,stone)
  rotate(key,i*pi/2)
 group(name+'Roof')
 for y,p,c in [(3.83,0,iron),(3.97,.1,gold),(4.1,.18,trim)]:box(0,y,0,w+p,.135,w+p,c)
arcade('Crossing',5.2,True)
roof(0,0,4.18,5.48,5.48,1.48)
group('CrossingRoof')
cyl(0,5.65,0,.42,.21,iron,8);lamp(0,6,0,1.2);spire(0,0,6.4,.56,.95)
# The house of stars. A tall ribbed lantern and an armillary crown.
arcade('StarHouse',5.6,False)
roof(0,0,4.18,5.91,5.91,1.84)
group('StarHouseRoof')
lathe(0,0,[(5.07,1.35),(5.34,1.17),(5.87,1.12),(6,.95)],slate,16)
for i in range(12):
 a=i*pi/6
 box(1.14*sin(a),5.65,-1.14*cos(a),.43,.44,.11,lit,a)
cyl(0,6,0,1.25,.13,gold,16)
lathe(0,0,[(6,1.2),(6.5,.94),(6.93,.14)],slate)
for sign in [-1,1]:
 for j in range(32):
  def point(k):
   a=k*pi/16
   return (.76*cos(a),7.72+.64*sin(a),sign*.42*sin(a))
  tube(point(j),point(j+1),.044,.044,gold,6)
ell(0,7.72,0,.31,.31,.31,lit)
jewel(0,8.54,0,.16,gold)
# The clock hands use an origin at the spindle. Deck heights match the sun lift.
extension('Horloge',4.8,4.8,8.47,False,True)
group('HorlogeRoof')
for side in [-1,1]:
 for t in [-1,1]:
  x=side*2.08;z=t*2.08
  cyl(x,8.96,z,.29,1.2,trim,10);spire(x,z,9.56,.41,1.6)
for r,z,c in [(1.55,-2.68,iron),(1.43,-2.75,gold),(1.34,-2.83,night),(1.06,-2.89,cream)]:
 roundel(0,6.25,z,r,c,48)
for j in range(60):
 a=pi*j/30
 box(1.21*sin(a),6.25+1.21*cos(a),-2.918,.085 if j%5==0 else .029,.235 if j%5==0 else .1,.058,gold,roll=-a)
for i in range(8):
 a=pi*i/4
 box(.82*sin(a),6.25+.82*cos(a),-2.95,.13,.13,.04,0xb37a30,roll=pi/4-a)
for name,l,c in [('HourHand',.69,0x9c2d46),('MinuteHand',.98,iron)]:
 group(name);box(0,l*.4,0,.09,l*1.2,.06,c)
 box(0,l*.89,0,.153,.153,.062,c,roll=pi/4);roundel(0,0,0,.142,gold)
# Gatehouse and line-building pieces.
group('Portcullis')
for s in [-1,1]:
 x=2.07*s
 for j in range(10):cyl(x,.21+j*.42,0,.76,.414,stone,10)
 for y,r,c in [(.19,.89,iron),(.46,.83,gold),(3.94,.83,trim),(4.14,.89,gold)]:cyl(x,y,0,r,.18,c,10)
 spire(x,0,4.24,.84,2.15)
 lamp(x,2.29,-.77,1.16)
 for t in [-1,1]:box(x+.45*t,3.42,-.62,.18,.77,.1,iron)
arch(0,0,1.53,2.41,.22)
box(0,4.19,0,3.39,.55,.92,stone)
for i in range(5):
 x=(i-2)*.65
 box(x,4.67,0,.42,.51,.62,trim);box(x,4.94,0,.45,.09,.64,gold)
box(0,3.7,0,2.53,.63,.29,iron)
for i in range(7):
 x=(i-3)*.33
 cyl(x,3.24,0,.012,.39,gold,6,.094)
group('Sentry')
for j in range(7):cyl(0,.22+j*.44,0,.84,.432,stone,12)
for y,r,c in [(.18,.95,iron),(.42,.91,gold),(2.88,.94,trim),(3.12,.98,gold)]:cyl(0,y,0,r,.22,c)
for i in range(8):
 a=i*pi/4;box(.73*sin(a),3.46,.73*cos(a),.36,.52,.34,trim,a)
 box(.82*sin(a),1.86,.82*cos(a),.14,.81,.1,iron,-a)
lamp(0,3.7,0,1.59)
group('Balustrade')
for i in range(7):
 x=(i-3)*.4
 lathe(x,0,[(0,.14),(.23,.083),(.38,.13),(.85,.062),(1,.13)],trim,8)
for y,w,h,d,c in [(.1,2.8,.2,.42,stone),(.96,2.8,.13,.32,trim),(1.065,2.8,.08,.36,gold)]:box(0,y,0,w,h,d,c)
group('Parterre')
for j in [-1,1]:
 for i in [-1,1]:
  box(i*.5,.015,j*.5,.986,.05,.986,trim)
  box(i*.5,.045,j*.5,.62,.012,.62,slate,pi/4)
  box(i*.5,.055,j*.5,.32,.011,.32,gold,pi/4)
  cyl(i*.5,.067,j*.5,.125,.016,stone,8)
for s in [-1,1]:
 box(s*.966,.051,0,.055,.017,2,gold)
 box(0,.051,s*.966,1.87,.017,.055,gold)

# Formal gardens. The water crown is a separate rotating part.
peach=0xff9477;rose=0xd73463;leaf=0x376953;jade=0x539874;linen=0xffeac2
def flower(x,y,z,c):
 for k in range(5):
  a=k*2*pi/5
  cyl(x+.064*cos(a),y,z+.064*sin(a),.061,.095,c,6,.075)
 cyl(x,y+.047,z,.049,.05,0xffcd4b,6)
group('Cascade')
for y,r,h,c in [(.11,1.88,.22,iron),(.25,1.81,.13,gold),(.32,1.78,.13,trim),(.42,1.61,.09,0x2a9ea2)]:
 cyl(0,y,0,r,h,c,40)
for j in range(32):
 a=j*pi/16
 box(1.7*sin(a),.44,1.7*cos(a),.325,.24,.22,stone,-a)
lathe(0,0,[(.4,.54),(.7,.27),(1.14,.2),(1.44,.94),(1.53,.96),(1.57,.18),(2.08,.15),(2.31,.52),(2.42,.53)],trim,32)
for y,r in [(1.5,.96),(2.39,.53),(.74,.31),(1.71,.23)]:rim(0,y,0,r,.045,gold)
for y,r in [(1.57,.916),(2.435,.49)]:cyl(0,y,0,r,.036,blue,32)
jewel(0,2.67,0,.3,gold)
group('Spray')
for j in range(10):
 a=pi*j/5
 for h,r in [(2.43,.43),(1.56,.91)]:
  def stream(t):
   R=r+t*.51
   return (R*sin(a),h+.97*t-(1.88 if h>2 else 2.04)*t*t,R*cos(a))
  for k in range(7):tube(stream(k/7),stream((k+1)/7),.024,.024,0x83e7ec,5)
  ell(*stream(.99),.069,.057,.069,0xcaeeff,7,4)
group('CypressPair')
for s in [-1,1]:
 x=s*.63
 lathe(x,0,[(0,.5),(.21,.47),(.26,.33),(.78,.51),(.93,.54)],trim,12)
 cyl(x,.84,0,.556,.096,gold);cyl(x,1.32,0,.112,1.06,dark)
 for j in range(6):
  r=.571-j*.051
  cyl(x,1.69+j*.33,0,r,.91,jade if j%2 else leaf,11,r*.32)
 jewel(x,3.97,0,.11,gold)
group('Peonies')
box(0,.15,0,2.4,.3,.85,stone);box(0,.32,0,2.4,.062,.86,gold)
for j in range(18):
 x=(j%6-2.5)*.36;z=(j//6-1)*.247;h=rng(.56,.91)
 ell(x,.46,z,.243,.2,.194,random.choice([jade,leaf,green]),7,4)
 cyl(x,(h+.45)/2,z,.014,h-.45,leaf,5)
 flower(x,h,z,random.choice([peach,rose,linen]))
group('GroveGate')
for side in [-1,1]:
 x=1.6*side
 pillar(x,0,2.89)
 lamp(x,3.04,0,1.3)
 for t in [-1,1]:tube((x,2.21,0),(x+t*.47,3.02,0),.078,.078,beam)
for i in range(8):box((i-3.5)*.52,3.47,0,.17,.15,1.31,dark)
for z in [-.39,.39]:
 box(0,3.19,z,4,.29,.17,oak)
 for j in range(22):
  x=rng(-1.87,1.87);y=rng(3.38,3.74)
  ell(x,y,z,.36,.23,.29,leaf if j%2 else green,7,4)
  for i in range(random.randint(2,5)):
   cyl(x,y-.13-i*.123,z*1.39,.107-.016*i,.16,0xd3aeef if i>=2 else 0x9452a8,7,.134-.016*i)
group('BeaconLamp')
lathe(0,0,[(0,.33),(.14,.33),(.27,.23),(.53,.17),(.7,.11),(2.04,.083),(2.25,.22)],iron,10)
for y in [.17,.66,1.84,2.09]:cyl(0,y,0,.18,.081,gold)
for s in [-1,1]:
 tube((0,2,0),(.39*s,2.37,0),.045,.045,gold,6);lamp(.39*s,2.46,0,.78)
lamp(0,2.86,0,1.18);spire(0,0,3.25,.31,.45)
# Furniture is centred again from its evaluated bounds by the game.
def legs(w,d,h):
 for s in [-1,1]:
  for t in [-1,1]:
   x=s*w;z=t*d
   lathe(x,z,[(0,.104),(.09,.078),(.29*h,.059),(.6*h,.09),(h,.086)],dark,8)
   cyl(x,.075,z,.09,.06,gold,8)
group('Divan')
legs(1.11,.33,.49)
for j in range(5):box(0,.51,(j-2)*.175,2.54,.128,.16,oak)
for i in range(3):box(0,.79+i*.165,.34,2.53,.12,.097,oak)
for side in [-1,1]:
 box(1.18*side,.85,.32,.1,.76,.12,dark)
 box(1.18*side,.817,0,.124,.105,.85,gold)
 cyl(1.18*side,.67,-.32,.05,.39,dark)
box(0,.91,.25,.35,.35,.058,verd,roll=pi/4)
group('FourPoster')
legs(.85,1.14,.54)
box(0,.39,0,1.97,.38,2.61,dark)
for y,c in [(.54,gold),(.25,oak)]:box(0,y,0,2.02,.064,2.66,c)
box(0,.691,0,1.89,.32,2.53,linen)
box(0,.79,-.365,1.92,.24,1.89,0x973555)
for j in [-1,1]:
 ell(j*.424,.936,.837,.46,.165,.31,cream,16,8)
 for s in [-1,1]:
  x=.933*j;z=1.234*s
  cyl(x,1.33,z,.083,2.66,dark);jewel(x,2.884,z,.151,gold)
  for y in [.62,1.64,2.47,2.739]:cyl(x,y,z,.106,.087,gold,10)
  for k in range(4):
   X=x-j*.094*k;Z=z-s*.11
   tube((X,2.61,Z),(x,1.39,Z),.091,.059,rose if k%2 else 0xab2745)
   tube((x,1.39,Z),(X,.38,Z),.054,.09,rose if k%2 else 0xab2745)
for k in range(7):box((k-3)*.25,.924,-.917,.161,.04,.161,gold,pi/4)
box(0,2.69,0,2.13,.155,2.73,0x852143)
for k in range(12):box((k-5.5)*.169,2.526,-1.308,.16,.15,.07,gold,roll=pi/4)
def case(w,h):
 box(0,h*.5,.231,w,h,.1,dark)
 for s in [-1,1]:box((w-.12)*.5*s,h*.5,0,.12,h,.58,beam)
 for y in [.14,h-.09]:
  box(0,y,0,w+.16,.18,.69,dark);box(0,y+.1,0,w+.16,.039,.705,gold)
 for j in range(1,5):box(0,.13+j*(h-.19)/5,0,w,.068,.54,oak)
group('Archives')
case(2.14,2.92)
for j in range(5):
 for k in range(14):
  x=(k-6.5)*.13;h=rng(.29,.444);y=.17+j*.546
  box(x,y+h/2,-.043,.116,h,.41,random.choice([verd,0x9f3353,0xad5e36,slate,purple,green]))
  for u in [.06,h-.054]:box(x,y+u,-.26,.11,.025,.03,gold)
group('Elixirs')
case(1.72,2.54)
for j in range(5):
 for k in range(6):
  x=(k-2.5)*.239;y=.196+j*.47;h=rng(.14,.24)
  c=random.choice([0x0dabab,0xe63f65,0xa14ad7,0x5fc575])
  lathe(x,0,[(y,.07),(y+h*.3,.105),(y+h*.73,.098),(y+h,.048),(y+h+.079,.044)],c,9)
  cyl(x,y+h+.079,0,.059,.059,gold,8)
  box(x,y+h*.45,-.093,.081,.066,.019,cream)
group('Trestle')
legs(1.19,.44,.92)
box(0,.91,0,2.81,.14,1.18,oak)
box(0,.995,0,2.82,.047,.47,red)
for i in [-1,0,1]:
 for s in [-1,1]:
  x=i*.8;z=.38*s
  cyl(x,.999,z,.182,.039,gold,18);cyl(x,1.02,z,.16,.035,linen,18)
  ell(x-.044,1.067,z,.096,.061,.06,0xdd934c,8,4)
  lathe(x+.25,z,[(.98,.07),(1.066,.023),(1.16,.073),(1.2,.074)],gold,9)
for i in [-1,1]:
 cyl(i*.57,1.16,0,.049,.31,cream);jewel(i*.57,1.39,0,.073,lit)
group('Stool')
legs(.24,.21,.55)
box(0,.47,0,.66,.13,.61,gold)
box(0,.592,0,.69,.18,.63,0x9d2855)
for i in [-1,1]:
 box(i*.29,.82,.26,.075,.93,.086,dark);jewel(i*.29,1.34,.26,.09,gold)
box(0,1.028,.26,.58,.32,.089,red)
box(0,1.03,.197,.17,.17,.04,gold,roll=pi/4)
group('Armour')
cyl(0,.096,0,.55,.192,dark,14);cyl(0,.21,0,.512,.048,gold,14)
steel=0x657b8e
for s in [-1,1]:
 x=.185*s
 box(x,.344,-.093,.253,.197,.43,iron)
 lathe(x,0,[(.4,.105),(.68,.134),(.9,.103),(1.07,.153)],steel,10)
 ell(x,.81,-.116,.134,.161,.068,gold,8,5)
 tube((s*.393,1.62,0),(s*.512,1.01,-.166),.125,.098,iron)
 ell(s*.419,1.582,0,.214,.172,.274,steel)
 cyl(s*.425,1.53,0,.22,.066,gold,10)
lathe(0,0,[(.92,.41),(1.25,.295),(1.55,.429),(1.74,.26)],steel,14)
for y,r in [(1.27,.334),(1.71,.31)]:cyl(0,y,0,r,.084,gold)
box(0,1.522,-.414,.22,.22,.045,gold,roll=pi/4)
ell(0,1.992,0,.297,.311,.31,steel)
box(0,2.016,-.287,.407,.081,.069,night)
for x in [-.11,0,.11]:box(x,1.882,-.295,.034,.138,.04,iron)
for j in range(6):ell(0,2.32+.19*sin(j*.54),j*.081,.06,.162,.12,red,10,6)
group('Scope')
for j in range(3):
 a=j*pi*2/3
 tube((.69*cos(a),0,.69*sin(a)),(0,1.46,0),.062,.086,oak,8)
cyl(0,1.427,0,.239,.24,gold)
for s,t,r,c in [(-1,-.5,.106,dark),(-.52,.18,.177,gold),(.16,.97,.242,slate),(.91,1.08,.267,gold),(1.07,1.09,.215,blue)]:
 tube((0,1.8+.43*s,-s),(0,1.8+.43*t,-t),r,r,c,18)
group('Screen')
for i in [-1,0,1]:
 x=i*.89;z=-abs(i)*.24;a=-i*.48
 box(x,1.14,z,.98,2.18,.093,dark,a);box(x,1.22,z,.86,1.93,.107,verd,a)
 for k in range(6):
  box(x,.45+k*.29,z,.78,.032,.131,gold,a)
 for k in [-1,0,1]:
  box(x+k*.17*cos(a),1.26,z+k*.17*sin(a),.03,1.8,.126,gold,a)
 box(x,1.29,z,.44,.44,.156,0x8f2547,a,roll=pi/4)
group('Lute')
# A console with a full keyboard and stepped organ pipes.
case(1.9,1.12)
for j in range(17):
 x=(j-8)*.099;h=1.06+.55*cos(j*pi/4)
 cyl(x,1.18+h/2,.15,.049,h,gold)
 box(x,1.181,-.23,.091,.085,.42,linen)
 if j%7 not in [2,6]:box(x+.044,1.26,-.14,.054,.071,.251,night)
box(0,1.27,.055,1.88,.18,.11,dark)

# The three badges share an attachment above the front arch. The cloth
# follows the chosen roof pigment, the raised device follows the metal.
for motif in ['Solar','Lunar','Thorn']:
 group(motif)
 for w,z,c in [(.845,0,gold),(.767,-.084,slate)]:
  box(0,.233,z,2*w,1.09,.114,c)
  box(0,-.288,z,w*1.41,w*1.41,.107,c,roll=pi/4)
 for s in [-1,1]:
  tube((s*.92,.84,0),(s*.92,-.47,0),.046,.046,gold)
  jewel(s*.92,-.58,0,.131,gold)
 tube((-1.11,.867,0),(1.11,.867,0),.057,.057,gold)
 if motif=='Solar':
  roundel(0,0,-.199,.312,gold)
  for j in range(12):
   a=j*pi/6;box(.48*sin(a),.48*cos(a),-.214,.076,.219,.072,gold,roll=-a)
 if motif=='Lunar':
  roundel(0,0,-.192,.528,gold,32);roundel(-.15,.133,-.283,.426,slate,32)
  box(-.24,.22,-.363,.22,.22,.056,gold,roll=pi/4)
 if motif=='Thorn':
  for s in [-1,1]:
   for k in range(3):tube((0,.23-k*.27,-.227),(.52*s,.52-k*.28,-.227),.105,.023,gold,7)
  tube((0,-.69,-.226),(0,.63,-.226),.072,.075,gold)
  jewel(0,.41,-.25,.158,cream)
# Build the GLB in origin space, then arrange a separate, editable contact sheet.
exec(lib[lib.index('exec(source[source.index("mat=bpy'):lib.index(" if key in ['Rampart'")])
for ob in sc.objects:
 if ob.name in ('Archives','FourPoster','Trestle','Stool','Screen','Divan','Lute','Elixirs','Sentry','Balustrade','Portcullis','Armour','Solar','Lunar','Thorn') or ob.name.endswith(('Left','Right','Front','Back')):
  mod=ob.modifiers.new('Hand finished edges','BEVEL');mod.width=.014;mod.segments=2;mod.limit_method='ANGLE';mod.angle_limit=1.39
bpy.ops.export_scene.gltf(filepath=str(out/'courts.glb'),export_format='GLB',export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression',export_yup=True,export_vertex_color='ACTIVE',export_cameras=False,export_lights=False)
objects=list(sc.objects)
models=['GrandHall','Crossing','StarHouse','Horloge','Portcullis','Sentry','Balustrade','Parterre','Cascade','CypressPair','Peonies','GroveGate','BeaconLamp','Divan','FourPoster','Archives','Elixirs','Trestle','Stool','Armour','Scope','Screen','Lute','Solar','Lunar','Thorn']
def show(o,key):
 name=o.name
 if name in ['HourHand','MinuteHand']:return key=='Horloge'
 if name=='Spray':return key=='Cascade'
 if name.startswith(key) and ('_' not in name or name.endswith(('W1','F2','R0'))):return True
 return False
def locate(o,x,y):
 o.location.x=x;o.location.y=y
 if o.name in ('HourHand','MinuteHand'):
  o.location.z=6.25;o.location.y+=3.07 if o.name=='MinuteHand' else 3
  o.rotation_euler.y=.62 if o.name=='HourHand' else -1.5
 if o.name=='HorlogeDeck':o.location.z=8.47
 if o.name in ['Solar','Lunar','Thorn']:o.location.z=1.23
for o in objects:
 o.hide_render=True;o.hide_set(True)
 for i,key in enumerate(models):
  if not show(o,key):continue
  o.hide_render=False;o.hide_set(False)
  if i<4:locate(o,(i-1.5)*7.4,-5)
  elif i<13:locate(o,(i-8)*4.19,1.75)
  else:locate(o,(i-19)*2.85,6.55)
def aim(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.light_add(type='SUN',location=(-9,8,14));sun=bpy.context.object;sun.data.energy=2.95;aim(sun,(0,0,0))
sc.world=bpy.data.worlds.new('Skylight');sc.world.color=(.57,.67,.8)
bpy.ops.object.camera_add(location=(-8,43,25));cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=42;aim(cam,(0,0,4.84))
sc.render.engine='CYCLES';sc.cycles.samples=5;sc.cycles.use_denoising=True
sc.render.resolution_x=1780;sc.render.resolution_y=992;sc.render.resolution_percentage=100
sc.render.filepath='/private/tmp/courts-study.png'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'PalaceCourts.blend'))
bpy.ops.render.render(write_still=True)
sc.render.film_transparent=True;sc.render.image_settings.file_format='WEBP';sc.render.image_settings.color_mode='RGBA';sc.render.image_settings.quality=94
sc.render.resolution_x=sc.render.resolution_y=256
deps=bpy.context.evaluated_depsgraph_get()
for key in models:
 visible=[]
 for o in objects:
  o.hide_render=not show(o,key);locate(o,0,0)
  if not o.hide_render:visible.append(o)
 bpy.context.view_layer.update()
 verts=[o.matrix_world@Vector(v) for o in visible for v in o.bound_box]
 mid=sum((Vector([f(v[j] for v in verts) for j in range(3)]) for f in [min,max]),Vector())*.5
 cam.location=mid+Vector((-6,16,7 if key!='Parterre' else 26));aim(cam,mid)
 bpy.context.view_layer.update()
 coords=[cam.matrix_world.inverted()@v for v in verts]
 cam.data.ortho_scale=max(abs(v[k]) for v in coords for k in range(2))*2.11
 sc.render.filepath=str(icons/(key+'.webp'));bpy.ops.render.render(write_still=True)
