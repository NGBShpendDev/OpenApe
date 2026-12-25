"""Cypress Rise modular wings, courtyard and mixable castle finishes. Run with Blender -b -P."""
from pathlib import Path
source=Path(__file__).with_name('build.py').read_text()
exec(compile(source[:source.index('def window(')],'build.py','exec'))
import bmesh
out=root/'art/home'
icons=out/'atelier'
section=group
def group(k):
 global sectionName
 sectionName=k;section(sectionName)
# Encode pigment family and the within-family variation in the second UV.
# The first coordinate retains the original masonry assembly timing.
original=piece
def piece(v,f,c,brightness=1):
 start=len(data[0])
 original(v,f,c,brightness)
 kind=0
 if c in (stone,oak,pine):kind=1
 if c==trim:kind=2
 if c==slate or c==verd:kind=3
 if c==lit:kind=4
 if c==gold:kind=5
 if 'Floor' in sectionName and c!=gold:kind=6 if c!=night else 7
 variation=rng(.12,.85)
 for i in range(start,len(data[0])):data[3][i]=(data[3][i][0],(kind+variation)/8)
def win(x,y,z,w,h,style):
 if style==0:
  classic(x,y,z,w,h);return
 # Raised radial tracery on a lancet or a round oculus.
 r=w*.5
 if style==2:
  r=min(h,w)*.54
  for k,(s,c) in enumerate([(1.2,trim),(1.09,iron),(.99,gold),(.91,lit)]):
   tube((x,y,z-k*.054),(x,y,z-k*.054-.08),s*r,s*r,c,24)
  for i in range(8):
   a=i*pi/4
   tube((x,y,z-.25),(x+cos(a)*r,y+sin(a)*r,z-.25),.03,.04,iron,6)
  tube((x,y,z-.26),(x,y,z-.35),r*.28,r*.22,gold,12)
  box(x,y,z-.355,r*.22,r*.22,.05,verd,roll=pi/4)
  return
 bottom=y-h*.46
 for k,(pad,c) in enumerate([(.16,trim),(.075,iron),(.033,gold),(0,lit)]):
  u=r+pad;b=bottom-pad
  outline=[(-u,b),(u,b),(u,y+h*.19),(.77*u,y+h*.33),(0,y+h*.55+pad),(-.77*u,y+h*.33),(-u,y+h*.19)]
  pts=[(x+dx,dy,z-k*.06+dz) for dz in [-.08,.02] for dx,dy in outline]
  piece(pts,[tuple(reversed(range(7))),tuple(range(7,14))]+[(i,(i+1)%7,7+(i+1)%7,7+i) for i in range(7)],c)
 for u in [-.5,0,.5]:
  t=y+h*(.51-.24*abs(u))
  box(x+r*u,(t+bottom)/2,z-.27,.064,t-bottom,.064,iron)
 for s in [-1,1]:
  tube((x+r*s,y+.14*h,z-.28),(x,y-.09*h,z-.28),.042,.042,iron,6)
  tube((x+r*s*.65,y+.34*h,z-.28),(x,y+.14*h,z-.28),.033,.033,iron,6)
 box(x,bottom-.15,z-.12,w+.48,.14,.56,trim)
 box(x,y+.14*h,z-.33,.19,.19,.07,gold,roll=pi/4)
exec(source[source.index('def window('):source.index('def main(')])
classic=window;hip=roof;boards=floorboards
def variants(part,fn,*args):
 for n in range(3):
  section(sectionName+'_'+part+str(n));fn(*args,n)
 section(sectionName)
def window(*args):variants('W',win,*args)
def crown(x,z,y,w,d,h,rows,style):
 if style==0:return hip(x,z,y,w,d,h,rows)
 for i,c in enumerate([iron,gold,slate]):
  box(x,y+.1*i,z,w-.1*i,.14,d-.1*i,c)
 if style==1:
  # Copper bell, with raised ribs and a gilt finial
  rad=min(w,d)*.466
  for j in range(9):
   a=j*pi/18;b=a+pi/18
   cyl(x,y+.22+h*(sin(a)+sin(b))*.425,z,rad*cos(a)+.04,h*(sin(b)-sin(a))*.85+.02,slate,32,rad*cos(b))
   for k in range(12):
    q=k*pi/6
    def pos(t):return (x+(rad+.064)*cos(t)*sin(q),y+.235+h*.85*sin(t),z+(rad+.064)*cos(t)*cos(q))
    tube(pos(a),pos(b),.051,.046,gold,6)
  cyl(x,y+.24+h*.85,z,.28,.36,gold,12,.14)
  cyl(x,y+.56+h*.85,z,.12,.62,gold,10,0)
 else:
  for sign in [-1,1]:
   for dx,dz in [(w,0),(0,d)]:
    count=round((dx+dz)/1.42)
    for j in range(count):
     t=(j+.5)/count-.5
     px=x+dx*t+(w-.55)*sign*.5*(dz>0);pz=z+dz*t+(d-.55)*sign*.5*(dx>0)
     box(px,y+.6,pz,.78,.71,.78,trim);box(px,y+.97,pz,.8,.09,.8,gold)
  hip(x,z,y+.21,w*.67,d*.67,h*.91,7)
def roof(x,z,y,w,d,h,rows=10):variants('R',crown,x,z,y,w,d,h,rows)
def surface(w,d,cx,cz,style):
 if style==0:
  for k in range(round(d*2.6)):
   n=round(d*2.6)
   box(cx,.015,cz-d*.5+(k+.5)*d/n,w,.044,d/n-.016,oak)
  return
 nx=round(w);nz=round(d)
 for i in range(nx):
  for j in range(nz):
   x=cx+w*((i+.5)/nx-.5);z=cz+d*((j+.5)/nz-.5)
   box(x,.01,z,w/nx-.012,.052,d/nz-.012,trim if style==2 or (i+j)%2 else night)
   if style==2:
    box(x,.038,z,.32,.004,.32,night,pi/4)
    box(x,.042,z,.18,.004,.18,gold,pi/4)
def floorboards(w,d):variants('F',surface,w*2,d,0,d/2)
exec(source[source.index('def main('):source.index("group('Pennant')")])
exec(source[source.index('for sign,name in'):source.index("group('RoostGear')")].replace('for j in range(14):box(x,.015,1.25+.5*j,7,.04,.487,pine)',"variants('F',surface,7,7,x,4.5)"))
group('Sanctum')
for s in (-1,1):tower(5*s,8.6,1.24,11.2)
group('Path')
for j in range(10):
 for i in [-1,0,1]:box(i*.97,.012,-.36-.73*j,.94,.054,.69,stone)
# Wings use through arches for chaining, and separate wall and roof meshes for cutaways.
def extension(key,w,d,h,glazed=False,tall=False):
 group(key+'Floor');variants('F',surface,w,d,0,0)
 for s in [-1,1]:
  group(key+('Right' if s>0 else 'Left'))
  for t in [-1,1]:
   x=s*(w/2-.15);z=t*(d/2-.15)
   box(x,1.95,z,.32,3.9,.32,trim)
   for y,size,col in [(.22,.46,iron),(.52,.4,gold),(3.44,.39,gold),(3.7,.47,trim)]:
    box(x,y,z,size,.19,size,col)
  x=s*(w/2-.14)
  stoneface(x,0,d-.32,.83 if glazed else 3.8,True)
  for j in [-1,0,1]:
   z=j*d*.28
   box(x,2,z,.33,2.52,d*.257,iron);box(x,2,z,.37,2.29,d*.233,lit)
   box(x,2,z,.42,2.31,.055,gold)
   for y in [1.48,2.52]:box(x,y,z,.43,.05,d*.25,iron)
  if glazed:box(x,3.54,0,.28,.52,d,trim)
  group(key+('Back' if s>0 else 'Front'))
  z=s*(d/2-.14)
  for t in [-1,1]:
   span=w/2-1.1
   stoneface(t*(1.1+span*.5),z,span,3.8)
   box(t*1.11,1.58,z,.23,3.16,.44,trim)
   lamp(t*1.29,2.44,z+s*.28,.72)
   tube((t*1.12,2.45,z),(0,3.39,z),.16,.16,gold,8)
   if w>5.1 and s<0:window(t*2.01,1.95,z-.15,.96,2.18)
  box(0,3.51,z,2.28,.58,.28,stone)
  box(0,3.29,z,.4,.43,.45,trim,roll=pi/4)
 group(key+'Roof')
 for y,p,c in [(3.8,.06,iron),(3.93,.14,gold),(4.04,.2,trim)]:box(0,y,0,w+p,.135,d+p,c)
 if h==0:
  roof(0,0,4.14,w+.34,d+.34,2)
  return
 if tall:
  for s in [-1,1]:
   for x in [-1,0,1]:
    if s<0:window(x*1.28,6.27,-d*.5+.08,.84,2.27)
   for j in [-1,0,1]:
    box(s*(w*.5-.13),6.13,j*1.22,.16,2.32,.76,iron)
    box(s*(w*.5-.065),6.13,j*1.22,.12,2.12,.61,lit)
    box(s*(w*.5-.01),6.13,j*1.22,.05,2.12,.07,gold)
  box(0,6.12,0,w-.33,4.17,d-.33,stone)
  for s in [-1,1]:
   for t in [-1,1]:cyl(s*(w*.5-.2),6.12,t*(d*.5-.2),.23,4.15,trim,8)
 # roof is taken off while the player stands on the lookout
 if tall:spire(0,0,h+.29,1.91,3.68)
 else:
  cyl(0,h+.42,0,1.34,.63,slate,24,1.13)
  cyl(0,h+.86,0,1.14,.29,gold,24,.61)
  lamp(0,h+1.49,0,1.32)
 group(key+'Deck')
 for y,p,c in [(-.32,.16,iron),(-.17,.28,gold),(-.07,.14,trim)]:
  box(0,y,0,w+p,.16,d+p,c)
 for s in [-1,1]:
  for j in range(4):
   for x,z in [(s*(w/2-.09),(j-1.5)*(d-.29)/4),((j-1.5)*(w-.29)/4,s*(d/2-.09))]:
    box(x,.38,z,.46,.74,.46,trim);box(x,.76,z,.52,.08,.52,gold)
 for i in range(24):
  a=i*pi/12
  box(1.45*sin(a),.02,1.45*cos(a),.2,.038,.35,slate,-a)
extension('Parlor',4.4,4.4,0)
extension('Orangery',6,4.6,0,True)
extension('Turret',4,4,4.55)
extension('Belfry',4.4,4.4,8.47,False,True)
group('Rampart')
stoneface(0,0,3,1.91)
for i in [-1,0,1]:
 box(i,2.18,0,.58,.58,.46,trim);box(i,2.48,0,.61,.085,.52,gold)
box(0,1.91,0,3,.13,.49,iron)
group('MoonGate')
for s in [-1,1]:
 x=s*1.5
 box(x,1.39,0,.34,2.78,.42,trim);lamp(x,3.2,0,.9)
 for y in [.23,2.6]:box(x,y,0,.57,.31,.61,iron);box(x,y+.18,0,.58,.08,.63,gold)
for i in range(19):
 a=pi*(i+.5)/19
 box(1.5*cos(a),2.5+1.5*sin(a),0,.39,.242,.43,stone,roll=a)
 for z in [-.24,.24]:box(1.67*cos(a),2.5+1.67*sin(a),z,.06,.3,.07,gold,roll=a)
box(0,4,0,.48,.48,.6,trim,roll=pi/4);box(0,4,0,.28,.28,.66,verd,roll=pi/4)
group('Pavers')
for i in range(2):
 for j in range(3):
  box(i-.5,.018,(j-1)*.66,.986,.051,.642,stone)
for s in [-1,1]:box(.93*s,.049,0,.052,.016,2,gold)
group('Rosette')
cyl(0,.014,0,1.47,.06,slate,40)
for r,s in [(1.33,.09),(.58,.052)]:
 for i in range(40):
  a=i*pi/20
  box(r*sin(a),.052,r*cos(a),r*.159,.019,s,gold,-a)
for i in range(12):
 a=pi*i/6
 box(.91*sin(a),.052,.91*cos(a),.32,.017,.32,trim,-a+pi/4)
cyl(0,.051,0,.36,.025,gold,12)
def bloom(x,y,z,c):
 for j in range(5):
  a=pi*2*j/5
  cyl(x+.071*sin(a),y,z+.071*cos(a),.082,.105,c,6,.045)
 cyl(x,y+.039,z,.049,.083,cream,8)
group('Hedge')
box(0,.28,0,2.48,.57,.73,0x274735)
for i in range(29):
 x=rng(-1.11,1.11);z=rng(-.27,.27);h=rng(.64,1)
 cyl(x,h-.26,z,.224,.55,random.choice([0x508046,0x357252,0x769754]),7,.142)
 if i%3==0:bloom(x,h,z,0xe9576d)
group('Willow')
for i in range(9):
 a=2*pi*i/9
 tube((0,.1,0),(1.45*sin(a),2.6,1.45*cos(a)),.19,.07,beam)
 for j in range(4):
  x=rng(.75,1.42)*sin(a);z=rng(.75,1.42)*cos(a);y=rng(2.48,3.16)
  cyl(x,y,z,.56,.69,random.choice([0xfaad9d,0xd56082,0xf6869b]),8,.33)
  if j%2==0:
   for k in range(5):cyl(1.15*x,y-k*.22,1.15*z,.124-.014*k,.27,0xd56082 if k%2 else 0xffbaaf,6,.07)
cyl(0,1.44,0,.37,2.88,dark,11,.18)
for i in range(64):
 a=rng(0,2*pi);r=rng(0,1.66)
 cyl(r*sin(a),3.66-.48*r+rng(-.19,.21),r*cos(a),.48,.57,random.choice([0xffb6b0,0xf28d96,0xffccb2]),8,.26)
group('Pool')
cyl(0,.12,0,1.78,.25,iron,40)
cyl(0,.265,0,1.65,.08,0x3096a6,40)
for j in range(32):
 a=pi*j/16
 box(1.69*sin(a),.27,1.69*cos(a),.321,.22,.21,stone,-a)
for i in range(15):
 x=rng(-1.2,1.2);z=rng(-.82,.82)
 cyl(x,.317,z,.18,.024,green,12)
 if i%3==0:bloom(x,.39,z,0xff8a9d)
# A shared vertex-painted material keeps assembled additions batchable.
exec(source[source.index("mat=bpy.data.materials.new('Cypress pigments')"):source.index('for key,(pos,fac,col,tex)')])
for key,(pos,fac,col,tex) in M.items():
 if not pos:continue
 mesh=bpy.data.meshes.new(key);mesh.from_pydata(pos,[],fac);mesh.update()
 mesh.materials.append(mat)
 att=mesh.color_attributes.new(name='Col',type='BYTE_COLOR',domain='POINT')
 att.data.foreach_set('color',[a for row in col for a in row])
 uv=mesh.uv_layers.new(name='Assembly')
 uv.uv.foreach_set('vector',[v for loop in mesh.loops for v in tex[loop.vertex_index]])
 ob=bpy.data.objects.new(key,mesh);sc.collection.objects.link(ob)
 bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
 if key in ['Rampart','MoonGate','Pavers','Pool'] or key.startswith(('Belfry','Turret','Orangery','Parlor')) and key.endswith(('Right','Left','Back','Front')):
  mod=ob.modifiers.new('Dressed edges','BEVEL');mod.width=.022;mod.segments=2;mod.limit_method='ANGLE';mod.angle_limit=1.38
print('STONEWORK',len(sc.objects))
bpy.ops.export_scene.gltf(filepath=str(out/'masonry.glb'),export_format='GLB',export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression',export_yup=True,export_vertex_color='ACTIVE',export_cameras=False,export_lights=False)
kit=['Parlor','Orangery','Turret','Belfry','MoonGate','Rampart','Hedge','Willow','Pavers','Pool','Rosette']
objects=list(sc.objects)
def visible(o,key):return o.name.startswith(key) and ('_' not in o.name or o.name.endswith(('W1','F2','R1')))
for o in objects:
 if o.name.endswith('Deck'):o.location.z=4.55 if o.name.startswith('Turret') else 8.47
 o.hide_render=True;o.hide_set(True)
for i,key in enumerate(kit):
 for o in objects:
  if not visible(o,key):continue
  o.hide_render=False;o.hide_set(False)
  x,y=[(-7,-3),(0,-3),(6,-3),(11,-3),(-1,2),(-5,2),(3,2),(-8,2),(-1,4),(6,2),(-5,5)][i]
  o.location.x=x;o.location.y=y
def aim(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.light_add(type='SUN',location=(-11,8,14));sun=bpy.context.object;sun.data.energy=2.8;aim(sun,(0,0,0))
sc.world=bpy.data.worlds.new('Dawn');sc.world.color=(.49,.57,.68)
bpy.ops.object.camera_add(location=(-16,36,21));cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=30;aim(cam,(1,0,5.35))
sc.render.engine='CYCLES';sc.cycles.samples=4;sc.cycles.use_denoising=True
sc.render.resolution_x=1160;sc.render.resolution_y=760;sc.render.resolution_percentage=100
sc.render.filepath='/private/tmp/masonry.png'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'Masonry.blend'))
bpy.ops.render.render(write_still=True)
sc.render.film_transparent=True;sc.render.image_settings.file_format='WEBP';sc.render.image_settings.color_mode='RGBA';sc.render.image_settings.quality=90
sc.render.resolution_x=sc.render.resolution_y=200
for key in kit:
 h={'Belfry':12.6,'Turret':6.5,'Parlor':6.5,'Orangery':6.5,'MoonGate':4.5,'Rampart':2.6,'Willow':3.5,'Hedge':1}.get(key,.35)
 for o in objects:
  o.hide_render=not visible(o,key)
  o.location.x=o.location.y=0
 cam.location=(-5,13,h*.5+(6 if h>=2 else 14));aim(cam,(0,0,h*.5))
 cam.data.ortho_scale=max(3.5,h*1.36,9.8 if key=='Orangery' else 4.2 if key in ['Pool','Willow','Rosette'] else 0)
 sc.render.filepath=str(icons/(key+'.webp'));bpy.ops.render.render(write_still=True)
