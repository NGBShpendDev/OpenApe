"""Cypress Rise interior kit, ornaments and fully traversable tower decks. Run with Blender -b -P."""
from pathlib import Path
import bmesh,json
# Reuse the original shop's metre scale, pigments and construction recipes. Separate
# items which were joined for construction so every pivot can be manipulated.
src=Path(__file__).with_name('build.py').read_text()
prefix=src[:src.index('# Join meshes')]
def split(old,new):
 global prefix
 assert old in prefix,old
 prefix=prefix.replace(old,new,1)
split(' pot(1.98*s',' group("Plant"+str(s+1));pot(1.98*s')
split(';pot(2.91*s',';group("Plant"+str(s+4));pot(2.91*s')
split(';pot(3.34*s',';group("Plant"+str(s+7));pot(3.34*s')
split(' x=3.72*s',' group("Stand"+str(s+1));x=3.72*s')
split(' x=s*2.96',' group("Flag"+str(s+1));x=s*2.96')
split(' x=-3+j*3',' group("Relic"+str(j));x=-3+j*3')
split(' tube((x,3.34',' group("Wind"+str(int(x>0)));tube((x,3.34')
split("group('RoostGear')","group('DenRug')")
split('for i in range(16):\n a=i*pi/8','group("Nest")\nfor i in range(16):\n a=i*pi/8')
split('for x in [6.3,7.28]:','for x in [6.3,7.28]:\n group("Jar"+str(int(x>7)))')
split(' x=7.6+i*1.42',' group("Target"+str(i));x=7.6+i*1.42')
split("group('ArcadeGear')","group('PlayRug')")
split('bench(-8.63','group("Billiards");bench(-8.63')
split(' x=-10.72+j*1.35',' group("Machine"+str(j));x=-10.72+j*1.35')
exec(compile(prefix,'build.py','exec'))
for k in list(M):
 if not M[k][0] or k.startswith(('Cabin','Hall','Roost','Arcade')) or k in ['Board','Path','Crown','KeepRoof','Sanctum','Fence','GardenGate','Pennant']:del M[k]
def ell(x,y,z,rx,ry,rz,col,n=20,m=10):
 pts=[(x,y-ry,z)];faces=[]
 for j in range(1,m):
  a=pi*(j/m-.5)
  for i in range(n):
   b=i*2*pi/n
   pts.append((x+rx*cos(a)*sin(b),y+ry*sin(a),z+rz*cos(a)*cos(b)))
 pts.append((x,y+ry,z))
 for i in range(n):
  k=(i+1)%n
  faces.append((0,1+k,1+i))
  for j in range(m-2):
   l=j*n+1
   faces.append((l+i,l+k,l+k+n,l+i+n))
  l=(m-2)*n+1;faces.append((l+i,l+k,len(pts)-1))
 piece(pts,faces,col)
def turn(x,z,profile,c,n=24):
 for (y,r),(y2,r2) in zip(profile,profile[1:]):cyl(x,(y+y2)/2,z,r,y2-y,c,n,r2)
def ring(x,y,z,r,t,c,vertical=False,ang=0,n=32):
 def p(i):
  a=i*2*pi/n
  return (x+r*sin(a)*cos(ang),y+(r*cos(a) if vertical else 0),z+r*sin(a)*sin(ang)+(0 if vertical else r*cos(a)))
 for i in range(n):tube(p(i),p(i+1),t,t,c,6)
# Refine the individual commissioned pieces
group('Bed')
for x in [-3.0,-2.1]:
 ell(x,1.09,5.96,.45,.17,.32,cream)
for j in range(7):box(-3.31+j*.255,1.027,4.89,.14,.028,.14,gold,pi/4)
group('Kitchen')
for j in range(9):
 a=j*2*pi/9;ell(2.68+.26*cos(a),1.8,1.15+.26*sin(a),.058,.034,.071,green if j%2 else cream,10,5)
for x in (2.14,3.21):ring(x,1.63,1.15,.134,.031,gold,True,0,14)
group('Library')
for y in [.25,.89,1.53,2.17,2.81]:box(2.62,y,6.15,2.39,.041,.05,gold)
group('Hearth')
for i in range(9):ell(rng(-.62,.62),.31,6.11,.13,.09,.13,0xd8511a,12,6)
for x in [-.82,.82]:
 for j in range(4):box(x,.39+.42*j,6.082,.145,.145,.043,gold,roll=pi/4)
group('Billiards')
for x in [-10.14,-8.63,-7.12]:
 for z in [3.56,5.08]:cyl(x,1.196,z,.105,.021,night,16)
for i in range(10):ell(-9.32+.16*int(math.sqrt(i*2)),1.245,4.31+(i%4-1.5)*.158,.079,.081,.079,[red,blue,cream,lit][i%4],12,7)
for j in range(4):
 group('Machine'+str(j));x=-10.72+j*1.35
 for i in range(3):cyl(x-.32+i*.136,1.26,6.26,.048,.053,[red,green,blue][i],12)
 box(x,.61,6.48,.64,.41,.045,night)
 box(x,.68,6.435,.24,.061,.05,gold)
 for i in range(5):box(x+.11*(i-2),1.75+.074*sin(i*2),6.33,.085,.091,.04,cream)
# New furniture is built around the origin. Positive z is the back of each piece.
wine=0x842b46;velvet=0x176364;midnight=0x182b3d;bronze=0xb47739;bone=0xf0ddb1
def legs(w,d,h):
 for s in [-1,1]:
  for t in [-1,1]:
   x=w*s;z=d*t
   turn(x,z,[(0,.08),(.08,.105),(.14,.047),(h-.11,.072),(h,.11)],dark,12)
   cyl(x,.105,z,.089,.037,gold,16)
def couch(length,c):
 legs(length/2-.18,.393,.435)
 box(0,.42,0,length,.27,1.04,dark)
 box(0,.52,0,length+.035,.045,1.07,gold)
 box(0,.98,.42,length,.98,.26,c,pitch=-.12)
 n=round(length/.85)
 for i in range(n):
  x=(length-.32)*((i+.5)/n-.5)
  ell(x,.65,-.067,(length-.26)/n*.57,.185,.52,c)
  ell(x,1.08,.269,(length-.26)/n*.55,.46,.16,c)
  for dx in [-.105,.105]:ell(x+dx,1.1,.119,.033,.035,.02,gold,10,6)
 for s in [-1,1]:
  x=(length/2-.095)*s
  box(x,.78,0,.22,.42,.99,c)
  tube((x,1,-.49),(x,1,.51),.151,.139,c,24)
  tube((x,1,-.51),(x,1,-.49),.104,.104,gold,24)
  ell(x,1,-.535,.061,.061,.044,bronze,12,6)
group('Settee');couch(2.53,velvet)
group('Chair');couch(1.12,wine)
group('Throne');couch(1.46,0x43315d)
for i in range(-4,5):
 h=2.9-abs(i)*.192
 box(.153*i,(h+1.31)/2,.449,.157,h-1.31,.19,gold)
 box(.153*i,(h+1.31)/2,.331,.105,h-1.46,.11,purple)
 ell(.153*i,h,.442,.08,.145,.08,lit,12,8)
for sz,col,z in [(.54,gold,.20),(.43,night,.15),(.28,blue,.095)]:box(0,2.06,z,sz,sz,.105,col,roll=pi/4)
group('Table')
turn(0,0,[(0,.49),(.09,.5),(.17,.31),(.25,.18),(.45,.12),(.57,.29),(.6,.42)],dark)
for y,r,h,c in [(.14,.36,.047,gold),(.595,.82,.068,bronze),(.66,.86,.084,oak),(.704,.79,.024,midnight),(.719,.721,.012,oak)]:cyl(0,y,0,r,h,c,48)
ring(0,.73,0,.46,.016,gold)
for i in range(8):
 a=i*pi/4;box(.24*sin(a),.732,-.24*cos(a),.088,.01,.334,cream,a)
group('Desk');legs(1,.364,.91)
for y,w,h,d,c in [(.72,2.11,.31,.75,beam),(.924,2.39,.124,1.02,pine),(.873,2.34,.031,1.04,gold),(.994,1.31,.018,.69,verd)]:box(0,y,0,w,h,d,c)
for i in [-1,0,1]:
 box(.68*i,.74,-.403,.64,.261,.07,oak)
 ell(.68*i,.74,-.465,.07,.05,.058,gold,12,7)
books(-1,.974,.235,4);bottle(.89,.98,.22,blue)
box(.075,1.02,-.03,.59,.023,.44,bone,.1)
for i in range(5):box(.08,1.036,-.18+i*.066,.32+(i%3)*.048,.006,.015,dark,.1)
group('Harp')
turn(0,0,[(0,.48),(.08,.52),(.17,.41),(.26,.29)],dark)
for j in range(12):
 x=-.62+.106*j
 tube((x,.29+.92*(x+.62),0),(x,1.94+.18*cos(x*6),0),.012,.012,gold,7)
for i in range(22):
 a=-.69+i*.065;b=a+.065
 tube((a,1.98+.18*cos(a*6),0),(b,1.98+.18*cos(b*6),0),.078,.078,pine)
tube((-.65,.19,0),(-.65,1.93,0),.12,.082,gold,20)
tube((-.65,.21,0),(.72,1.72,0),.21,.088,oak,18)
for x in [-.65,.72]:ell(x,1.952,0,.135,.135,.135,lit)
group('Orrery')
turn(0,0,[(0,.55),(.095,.55),(.142,.44),(.24,.4),(.56,.22),(.736,.474),(.8,.51)],midnight)
for y,r in [(.11,.53),(.28,.4),(.69,.456),(.816,.52)]:cyl(0,y,0,r,.046,gold,32)
ell(0,1.54,0,.43,.43,.43,0x216882,32,19)
for j in range(3):ring(0,1.54,0,.496+.084*j,.023,gold,True,pi*j/3,36)
ring(0,1.54,0,.706,.027,bronze)
for x,y,z in [(.706,1.54,0),(-.5,1.54,.5),(0,2.236,0)]:ell(x,y,z,.094,.094,.094,lit,16,8)
group('Brazier')
turn(0,0,[(0,.384),(.14,.41),(.24,.21),(.76,.13),(.9,.31),(1.23,.54)],iron)
for y,r in [(.15,.411),(.74,.202),(1.22,.571)]:cyl(0,y,0,r,.074,gold,32)
for i in range(11):
 a=i*2*pi/11;tube((.33*sin(a),1.24,.33*cos(a)),(.21*sin(a+.6),1.77+.18*sin(3*a),.21*cos(a+.6)),.133,.014,0xe98728)
ell(0,1.53,0,.252,.466,.252,lit)
group('Evergreen')
turn(0,0,[(0,.34),(.12,.37),(.54,.458),(.69,.52)],verd)
cyl(0,.66,0,.536,.083,gold,28)
cyl(0,1.25,0,.116,1.56,oak)
for i in range(33):
 a=i*2.4;f=i/33;r=.53*(1-f**3)
 ell(r*sin(a),1.33+f*1.29,r*cos(a),.29,.358,.31,[green,0x39714c,0x79a142][i%3],11,7)
 if i%4==0:ell((r+.269)*sin(a),1.27+f*1.29,(r+.269)*cos(a),.097,.108,.097,lit,12,7)
group('Bath')
for i in range(32):
 a=i*pi/16
 box(1.23*sin(a),.52,-1.23*cos(a),.228,1,.151,oak if i%2 else pine,a)
for y in [.2,.85]:ring(0,y,0,1.3,.05,iron)
cyl(0,.85,0,1.18,.083,blue,48)
for j in range(8):
 x=rng(-.76,.76);z=rng(-.7,.7);ell(x,.9,z,.15,.042,.19,green);ell(x,.96,z,.063,.064,.063,cream)
group('Runner')
for i,c in enumerate([wine,gold,night,velvet]):cyl(0,.043+i*.011,0,1.48-i*.059,.012,c,64)
for i in range(16):
 a=i*pi/8
 box(1.09*sin(a),.09,-1.09*cos(a),.19,.01,.19,gold,a+pi/4)
 box(.46*sin(a),.09,-.46*cos(a),.12,.01,.77,bone if i%2 else gold,a)
group('Lantern')
turn(0,0,[(0,.266),(.1,.284),(.24,.119),(1.26,.065),(1.38,.221)],midnight,18)
for y in [.14,1.21,1.41,2.09]:cyl(0,y,0,.294 if y>1.32 else .161,.064,gold)
ell(0,1.75,0,.269,.42,.269,lit)
for i in range(6):
 a=i*pi/3;cyl(.245*sin(a),1.75,.245*cos(a),.024,.69,bronze,8)
cyl(0,2.22,0,.349,.243,verd,12,.073)
ell(0,2.397,0,.059,.11,.059,gold)
group('Mirror')
for x in [-.55,.55]:
 box(x,.164,0,.136,.294,.83,oak)
 cyl(x,1.16,0,.056,2.13,gold)
 ell(x,2.32,0,.109,.18,.109,lit)
for rx,ry,d,z,c in [(.66,1.09,.14,0,bronze),(.589,1,.104,-.068,gold),(.542,.936,.098,-.093,0x8dc3c8)]:ell(0,1.34,z,rx,ry,d,c,36,21)
group('Chest');legs(.633,.319,.36)
box(0,.521,0,1.55,.57,.885,oak)
tube((-.764,.78,0),(.764,.78,0),.442,.442,dark,32)
for x in [-.58,.58]:
 box(x,.523,0,.105,.59,.905,gold)
 tube((x-.05,.78,0),(x+.05,.78,0),.458,.458,gold,32)
box(0,.742,-.47,.24,.29,.071,gold);ell(0,.72,-.524,.06,.08,.034,night,12,8)
furniture=list(M)
# Floor geometry uses the same coordinates as the original building. The shell
# is replaced by the inhabited cross section while visiting the upper floors.
group('Lift')
for y,r,c in [(.05,1.08,iron),(.088,1.01,gold),(.101,.94,midnight),(.115,.78,blue),(.13,.72,verd)]:
 cyl(0,y,0,r,.035,c,48)
for i in range(12):
 a=i*pi/6
 box(.863*sin(a),.14,-.863*cos(a),.093,.029,.093,cream,a+pi/4)
 box(.346*sin(a),.155,-.346*cos(a),.117,.02,.52,cream if i%2 else gold,a)
cyl(0,.175,0,.159,.033,lit,12)
group('Parquet')
box(0,-.16,4.5,10.18,.292,9.2,midnight)
for i in range(20):
 for j in range(18):
  x=i*.5-4.75;z=j*.5+.25
  box(x,-.01,z,.495,.06,.495,oak if (i+j)%2 else 0x895331)
for s in [-1,1]:
 for d,c in [(0,gold),(.105,midnight),(.24,gold)]:
  box((4.55-d)*s,.031,4.5,.055,.021,8.16-2*d,c)
  box(0,.031,4.5+(4.06-d)*s,9.11-2*d,.021,.055,c)
group('Terrace')
box(0,-.15,4.5,10.21,.29,9.18,iron)
for i in range(10):
 for j in range(9):box(i-4.5,0,j+.5,.98,.04,.98,trim if (i+j)%2 else 0xb7a491)
for s in [-1,1]:
 for i in [-1,1]:
  x=3.1*s;z=4.5+i*2.65
  turn(x,z,[(0,.354),(.21,.355),(.37,.243),(2.6,.179),(2.79,.335),(2.94,.34)],cream,16)
  for y in [.24,2.62]:cyl(x,y,z,.277,.107,gold,20)
  group('ArcNorth' if i<0 else 'ArcSouth')
  for k in range(6):
   box(x-(k+.5)*.519*s,2.81+.061*k,z,.532,.31,.396,trim,roll=-s*.117)
   box(x-(k+.5)*.519*s,3.01+.061*k,z,.532,.081,.427,gold,roll=-s*.117)
  if s==1:
   box(0,3.12,z,.55,.56,.54,slate,roll=pi/4)
   for j in [-1,1]:box(0,3.12,z+.298*j,.34,.34,.093,gold,roll=pi/4)
  group('Terrace')
for axis in range(4):
 # walls: north, east, south, west. End sections are removed when rear towers exist.
 for extension in [False,True]:
  if extension and axis==0:continue
  group(('Infill' if extension else 'Wall')+str(axis))
  a=axis*pi/2
  def local(x,z=0):
   return ((5+z)*sin(a)+x*cos(a) if axis%2 else x*cos(a),4.5-(4.5+z)*cos(a)+x*sin(a))
  def block(pos,y,w,h,d,c,offset=0):
   x,z=local(pos,offset);box(x,y,z,w,h,d,c,a)
  line=[-2,-1,0,1,2] if axis%2==0 else [-1.5,-.5,.5,1.5]
  if extension:line=[-4,-3,3,4] if axis==2 else ([2.5,3.5] if axis==1 else [-3.5,-2.5])
  for i in line:
   block(i,.42,1,.84,.32,stone)
   for y,c in [(.27,trim),(.76,gold),(3.24,trim),(3.56,gold)]:block(i,y,1,.099,.4,c)
   block(i,3.43,1,.342,.32,stone)
   block(i,2,.99,2.39,.122,0x487a8c,.05)
   for t in [-.45,0,.45]:block(i+t,2,.06,2.44,.28,bronze)
   for t in [1.08,2.64,2.96]:block(i,t,1,.056,.26,gold)
   if i%2==0 or i%2==.5:
    block(i-.5,1.94,.274,3.88,.52,cream)
    if not (axis==1 and abs(i-.5)<1.3):
     x,z=local(i-.5,-.39);lamp(x,2.12,z,.88)
  group(('EdgeFill' if extension else 'Rail')+str(axis))
  for i in line:
   block(i,.294,1,.58,.4,stone);block(i,.65,1,.13,.471,gold)
   block(i,.92,.582,.49,.39,trim);block(i,1.18,.62,.09,.454,slate)
for j,(x,z) in enumerate([(-4.72,.25),(4.72,.25),(-4.72,8.75),(4.72,8.75)]):
 group('Bastion'+str(j))
 for y,r,c in [(-.14,2.24,iron),(-.031,2.17,gold),(.007,2.04,slate),(.025,1.82,verd),(.034,1.59,bronze),(.046,1.54,midnight)]:
  cyl(x,y,z,r,.036,c,40)
 for k in range(16):
  a=k*pi/8
  box(x+.63*sin(a),.071,z-.63*cos(a),.084,.012,.89,gold if k%2 else cream,a)
  box(x+1.35*sin(a),.073,z-1.35*cos(a),.124,.015,.124,gold,a+pi/4)
 for k in range(24):
  a=k*pi/12;u=x+2.14*sin(a);v=z-2.14*cos(a)
  if abs(u)<5.27 and -.3<v<9.3:continue
  box(u,.38,v,.569,.73,.298,stone,a)
  box(u,.782,v,.58,.105,.36,gold,a)
  if k%2==0:box(u,1.03,v,.445,.463,.31,trim,a)
  if k%6==0:lamp(u,1.672,v)
# Small bevels on hard furniture edges catch window light. Keep architectural
# trim and curved ornaments light enough to instance through the editor.
mat=bpy.data.materials.new('Oiled walnut and gilt');mat.use_nodes=True
nt=mat.node_tree;bs=nt.nodes.get('Principled BSDF')
vc=nt.nodes.new('ShaderNodeVertexColor');vc.layer_name='Col'
nt.links.new(vc.outputs[0],bs.inputs['Base Color']);bs.inputs['Roughness'].default_value=.58
for key,(pos,fac,col,tex) in M.items():
 mesh=bpy.data.meshes.new(key);mesh.from_pydata(pos,[],fac);mesh.update()
 mesh.materials.append(mat)
 att=mesh.color_attributes.new(name='Col',type='BYTE_COLOR',domain='POINT')
 att.data.foreach_set('color',[a for row in col for a in row])
 ob=bpy.data.objects.new(key,mesh);sc.collection.objects.link(ob)
 if key in ('Chair','Settee','Throne','Desk','Bed','Canopy','Chest','Billiards','Library','Kitchen','Banquet','Hearth','Bath','Table','Mirror') or key.startswith('Machine'):
  b=bmesh.new();b.from_mesh(mesh)
  edges=[e for e in b.edges if e.calc_face_angle(0)>1.1 and e.calc_length()>.09 and min(a.calc_length() for v in e.verts for a in v.link_edges)>.065]
  if edges:bmesh.ops.bevel(b,geom=edges,offset=.025,segments=3,profile=.5,affect='EDGES')
  b.to_mesh(mesh);b.free();mesh.update()
print('ATELIER',len(M),'pieces')
out=root/'art/home'
bpy.ops.export_scene.gltf(filepath=str(out/'atelier.glb'),export_format='GLB',export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression',export_yup=True,export_vertex_color='ACTIVE',export_cameras=False,export_lights=False)
def aim(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
sc.world=bpy.data.worlds.new('Atrium');sc.world.color=(.39,.42,.51)
for xyz,power,width,color in [((6,3,11),1650,6,(1,.8,.57)),((-6,-6,7),1050,5,(.56,.83,1)),((0,-12,10),1180,7,(1,.74,.47))]:
 bpy.ops.object.light_add(type='AREA',location=xyz)
 ob=bpy.context.object;ob.data.energy=power;ob.data.size=width;ob.data.color=color;aim(ob,(0,-3,0))
bpy.ops.object.camera_add(location=(6,10,11))
cam=sc.camera=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=18;aim(cam,(0,-4.5,1))
sc.render.engine='CYCLES';sc.cycles.samples=5;sc.cycles.use_denoising=True
sc.render.resolution_x=1400;sc.render.resolution_y=1000;sc.render.resolution_percentage=100
sc.view_settings.look='AgX - Medium High Contrast'
show={'Parquet','Wall1','Wall2','Wall3','Bastion0','Bastion1','Bastion2','Bastion3'}
for key in M:sc.objects[key].hide_render=key not in show;sc.objects[key].hide_set(key not in show)
for k,x,z in [('Throne',0,7.51),('Orrery',3,6.8),('Harp',-3.4,5.5),('Settee',-2,2.8),('Table',-2,1.26),('Runner',-2,1.82),('Lantern',2,7.63),('Evergreen',-1.6,7.65),('Desk',3,2.4),('Lift',0,4.55)]:
 o=sc.objects[k];o.location=(x,-z,0);o.hide_set(False);o.hide_render=False
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'Atelier.blend'),compress=True)
sc.render.filepath='/private/tmp/atelier.png';bpy.ops.render.render(write_still=True)
sc.render.film_transparent=True;sc.render.image_settings.file_format='WEBP';sc.render.image_settings.color_mode='RGBA';sc.render.image_settings.quality=88
sc.render.resolution_x=sc.render.resolution_y=200
icons=out/'atelier';icons.mkdir(exist_ok=True)
for name in furniture:
 for key in M:sc.objects[key].hide_render=key!=name
 obj=sc.objects[name];verts=[Vector(v) for v in obj.bound_box]
 ctr=sum(verts,Vector())/8;obj.location=-ctr
 cam.location=(3.5,8,4.1);aim(cam,(0,0,0));bpy.context.view_layer.update()
 cam.data.ortho_scale=max(abs(value) for v in verts for value in (cam.matrix_world.inverted()@(v-ctr))[:2])*2.12
 sc.render.filepath=str(icons/(name+'.webp'));bpy.ops.render.render(write_still=True)
