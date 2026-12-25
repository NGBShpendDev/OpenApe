"""Master carpenters' courtyard. Local origins at ground level, moving parts at the axle."""
from pathlib import Path
src=Path(__file__).with_name('build.py').read_text()
exec(compile(src[:src.index('def tower(')],'build.py','exec'))
import bmesh
out=root/'art/home'
def wheel(r,y,z,c,thick=.056,n=36):
 for j in range(n):
  a=j*pi*2/n;b=(j+1)*pi*2/n
  tube((r*cos(a),y+r*sin(a),z),(r*cos(b),y+r*sin(b),z),thick,thick,c,7)
def hoop(r,y,c):
 for j in range(40):
  a=j*pi/20;b=(j+1)*pi/20
  tube((r*cos(a),y,r*sin(a)),(r*cos(b),y,r*sin(b)),.036,.036,c,7)
def gem(x,y,z,r,c):
 cyl(x,y-r*.55,z,.004,r*1.12,c,8,r)
 cyl(x,y+r*.55,z,r,r*1.12,c,8,.005)
def plinth(w,d):
 for y,h,s,c in [(.09,.18,0,iron),(.21,.08,.08,gold),(.27,.1,.16,stone)]:
  box(0,y,0,w-s,h,d-s,c)
group('Joiner')
for x in [-1.18,1.18]:
 for z in [-.51,.51]:
  box(x,.62,z,.19,1.21,.19,dark)
  for y in [.22,.95]:box(x,y,z,.21,.14,.21,gold)
 for s in [-1,1]:box(x,.59,0,.119,.14,1.46,oak,pitch=s*.52)
for z in [-.47,.47]:
 box(0,.79,z,2.57,.47,.19,beam)
 for x in [-.84,0,.84]:
  box(x,.8,z*1.28,.73,.36,.13,oak)
  box(x,.8,z*1.43,.18,.09,.07,gold)
for i in range(5):box(0,1.13,(i-2)*.285,2.98,.19,.28,pine)
for i in range(6):box(0,.39,(i-2.5)*.17,2.64,.11,.154,oak)
# Drafting roll, brass rule, joiner's square and lamp.
box(-.16,1.242,-.04,1.33,.032,.89,0x286377)
for x in [-.85,.52]:
 tube((x,1.29,-.54),(x,1.29,.46),.098,.098,cream,16)
for k in range(7):box(-.52+.12*k,1.267,.04,.012,.012,.41,cream)
for a in [-1,1]:box(-.16,1.271,a*.16,.81,.015,.017,cream)
box(-.24,1.28,-.13,.89,.036,.04,gold,.13)
box(.2,1.28,-.21,.067,.045,.38,gold)
lamp(-1.13,1.63,.16,1.04)
for i in range(4):cyl(.96,1.285+.095*i,.22,.25,.1,verd if i%2 else gold,8)
box(.89,1.28,-.3,.44,.1,.23,iron)
tube((.89,1.31,-.24),(1.24,1.31,.23),.05,.05,beam)
group('Vesper')
plinth(2.88,1.62)
for x in [-1.08,1.08]:
 box(x,1.94,0,.32,3.36,.37,beam)
 for y in [.45,.81,2.78,3.32]:
  box(x,y,0,.45,.15,.51,gold);box(x,y+.13,0,.38,.12,.44,verd)
 lamp(x,2.44,-.38,.68)
 box(x*.78,3.08,0,.17,.95,.26,dark,roll=.61*(1 if x>0 else -1))
box(0,3.48,0,2.99,.21,.48,dark)
roof(0,0,3.54,3.32,1.97,1.1,6)
gem(0,4.88,0,.2,blue)
for i,(y,h,r,t,c) in enumerate([(1.24,.13,.83,.83,gold),(1.36,.12,.84,.71,0xc4833b),(1.51,.18,.71,.58,gold),(1.98,.79,.58,.51,0xbf7b32),(2.39,.08,.54,.54,gold),(2.59,.34,.53,.34,gold),(2.79,.07,.35,.33,iron),(3.1,.62,.11,.11,gold)]):
 cyl(0,y,0,r,h,c,32,t)
for i in range(12):
 a=i*pi/6
 gem(.56*sin(a),1.98,.56*cos(a),.115,verd)
cyl(0,1.11,0,.124,.45,iron);gem(0,.86,0,.15,blue)
group('Mill')
plinth(3.76,2.26)
for s in [-1,1]:
 z=.82*s
 for sign in [-1,1]:
  box(.58*sign,1.15,z,.23,2.23,.24,oak,roll=sign*.54)
  box(sign, .53,z,.36,.39,.36,iron)
 box(0,1.46,z,1.25,.19,.24,beam)
 tube((0,1.97,z),(0,1.97,1.08*s),.28,.27,gold,16)
 tube((0,1.97,1.08*s),(0,1.97,1.145*s),.18,.18,verd,12)
box(0,.33,0,3.61,.052,1.92,0x278e96)
group('Rotor')
for s in [-1,1]:
 for r,col in [(1.46,beam),(1.31,gold)]:
  wheel(r,0,s*.54,col,.071,32)
for i in range(16):
 a=i*pi/8
 box(1.47*cos(a),1.47*sin(a),0,.29,.107,1.28,pine,roll=a)
 for s in [-1,1]:
  if i%2==0:box(.76*cos(a),.76*sin(a),.54*s,1.42,.126,.14,oak,roll=a)
  gem(1.45*cos(a),1.45*sin(a),s*.621,.067,gold)
tube((0,0,-.8),(0,0,.8),.19,.19,iron,16)
group('Meridian')
for y,h,r,t,c in [(.13,.25,1.77,1.68,iron),(.28,.1,1.68,1.68,gold),(.38,.11,1.57,1.47,trim),(.55,.26,1.27,1.15,slate),(.78,.23,.65,.41,gold),(.96,.15,.42,.42,verd)]:
 cyl(0,y,0,r,h,c,40,t)
for j in range(12):
 a=j*pi/6
 gem(1.26*cos(a),.64,1.26*sin(a),.093,blue)
for s in [-1,1]:
 cyl(s*1.24,1.43,0,.139,1.84,trim,12,.11)
 cyl(s*1.24,2.33,0,.187,.21,gold)
 gem(s*1.24,2.65,0,.18,blue)
wheel(1.18,2.37,0,gold,.066,48)
group('Orbit')
for j in range(16):
 a=pi*j/16
 b=pi*(j+1)/16
 cyl(0,-.48*(cos(a)+cos(b))/2,0,.48*sin(a),.48*(cos(a)-cos(b))+.002,blue,28,.48*sin(b))
for k in range(3):
 tilt=.38+k*.63;r=.71+k*.141
 def pt(a):return (r*cos(a),r*sin(a)*sin(tilt),r*sin(a)*cos(tilt))
 for j in range(48):
  tube(pt(j*pi/24),pt((j+1)*pi/24),.031,.031,gold,6)
 gem(*pt(k*2.4),.112,[red,cream,verd][k])
group('Scaffold')
for x in [-1.36,1.36]:
 cyl(x,1.58,0,.091,3.16,oak,8)
 for y in [.18,1.45,2.84]:
  cyl(x,y,0,.11,.15,iron,8)
 lamp(x,3.31,0,.64)
for y in [.31,1.55,2.79]:
 box(0,y,0,2.91,.14,.18,beam)
for s in [-1,1]:box(0,1.57,.1*s,3.61,.11,.12,pine,roll=s*.73)
for z in [-.17,.17]:box(0,2.93,z,3.18,.12,.31,oak)
exec(src[src.index("mat=bpy.data.materials.new('Cypress pigments')"):src.index("print('CYPRESS'")])
for ob in sc.objects:
 mesh=ob.data
 bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
 if ob.name not in ['Orbit','Rotor','Scaffold']:
  mod=ob.modifiers.new('Brushed edge','BEVEL');mod.width=.012;mod.segments=2;mod.limit_method='ANGLE';mod.angle_limit=1.32
bpy.ops.export_scene.gltf(filepath=str(out/'guild.glb'),export_format='GLB',export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression',export_yup=True,export_vertex_color='ACTIVE',export_cameras=False,export_lights=False)
def aim(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
objects=list(sc.objects)
sc.objects['Rotor'].location.z=1.97;sc.objects['Orbit'].location.z=2.37
groups={'Mill':(['Mill','Rotor'],1.96,5.8),'Vesper':(['Vesper'],2.48,6),'Joiner':(['Joiner'],.86,3.88),'Meridian':(['Meridian','Orbit'],1.76,4.8)}
for i,(key,(names,h,d)) in enumerate(groups.items()):
 for name in names:sc.objects[name].location.x=(i-1.5)*4.22
sc.objects['Scaffold'].location.y=-5
bpy.ops.object.light_add(type='SUN',location=(5,9,11));sun=bpy.context.object;sun.data.energy=2.4;aim(sun,(0,0,0))
sc.world=bpy.data.worlds.new('Fog');sc.world.color=(.57,.66,.71)
bpy.ops.object.camera_add(location=(-8,30,14));cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=19;aim(cam,(0,0,2.22))
sc.render.engine='CYCLES';sc.cycles.samples=5;sc.cycles.use_denoising=True
sc.render.resolution_x=1100;sc.render.resolution_y=590;sc.render.resolution_percentage=100
sc.render.filepath='/private/tmp/guild-study.png'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'Carpenters.blend'))
sc.objects['Scaffold'].hide_render=True
bpy.ops.render.render(write_still=True)
sc.render.film_transparent=True;sc.render.image_settings.file_format='WEBP';sc.render.image_settings.color_mode='RGBA';sc.render.image_settings.quality=92
sc.render.resolution_x=sc.render.resolution_y=220
for key,(names,h,d) in groups.items():
 for o in objects:o.hide_render=o.name not in names;o.location.x=0
 cam.location=(-5,14,h+6);aim(cam,(0,0,h));cam.data.ortho_scale=d
 sc.render.filepath=str(out/'atelier'/(key+'.webp'));bpy.ops.render.render(write_still=True)
