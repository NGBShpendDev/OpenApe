"""Marked climbing grips and freshwater trail. Local Y up in game metres."""
from pathlib import Path
folder=Path(__file__).parent
lib=(folder.parent/'cypress/build.py').read_text()
exec(lib[:lib.index('def window(')])
out=root/'art/hero'
# Local +X along the limb. Grip zone at Y=3.4, with a clear approach along Z.
group('Bough')
for h in [.93,1.67,2.41,3.15,3.89,4.63]:
 for i in range(12):
  a=i*pi/6
  box(.566*cos(a),h,.566*sin(a),.115,.059,.30,0xb37b3f if i%2 else 0xffcf78,a)
for s in [-1,1]:
 tube((0,2.46,s*.33),(.92,3.23,s*.051),.153,.092,beam)
tube((0,3.17,0),(1.34,3.4,0),.228,.123,beam)
tube((1.3,3.4,0),(3.35,3.4,0),.127,.081,dark)
for x in [1.62,3.17]:
 for j in [-1,0,1]:tube((x+j*.08,3.4,0),(x+j*.08+.066,3.4,0),.136,.136,gold if j else blue,12)
for j in range(16):tube((1.83+j*.078,3.4,0),(1.887+j*.078,3.4,0),.112,.112,0x50daca,9)
for i in [-1,1]:
 tube((3.3,3.4,0),(3.79,3.89,i*.41),.089,.026,beam,7)
 for j in range(5):
  box(3.74+rng(-.2,.25),3.9+rng(-.06,.19),i*.4+rng(-.24,.24),.58,.065,.18,0x409069,j*.75,roll=rng(-.77,.67))
# West stair at the mantle landing. Origin on its west lip, local -X downhill.
group('WestStair')
for i in range(16):
 x=-.125-.25*i; y=-i*.25
 box(x,y-2.38,0,.25,4.57,1.58,0x5c6261)
 for j in [-1,1]:
  box(x,y-.05,.39*j,.249,.1,.772,0xa19d8b if i%4 else 0xc7b68a)
  box(x,y-.087,.825*j,.256,.174,.12,slate)
  if i%4==0:box(x,y+.003,.72*j,.14,.008,.08,blue)
 box(x-.118,y-.022,0,.027,.044,1.57,gold if i%4==0 else 0x80765d)
group('Nacre')
for i in range(8):
 a=i*pi/4
 x=.24*cos(a);z=.24*sin(a)
 tube((0,0,0),(x,.11,z),.11,.07,0xeb997a,7)
 tube((x,.11,z),(1.32*x,.22,1.32*z),.086,.01,0xffd78b,7)
for i in range(6):
 a=i*pi/6;b=(i+1)*pi/6
 cyl(0,.32-.082*(cos(a)+cos(b)),0,.167*sin(a),.167*(cos(a)-cos(b)),0xaaffee,16,.167*sin(b))
group('Kelp')
for i in range(13):
 a=i*2.4;x=.32*sin(a);z=.32*cos(a);h=rng(.43,1.38)
 col=[0x278172,0x599867,0x44baa3][i%3]
 for j in range(4):
  def pt(u):return (x*(1+u)+.09*sin(6*u),h*u,z*(1+u))
  tube(pt(j/4),pt((j+1)/4),.064-j*.011,.053-j*.014,col,5)
exec(lib[lib.index("mat=bpy.data.materials.new('Cypress pigments')"):lib.index('for key,(pos,fac,col,tex)')])
for key,(pos,fac,col,tex) in M.items():
 mesh=bpy.data.meshes.new(key);mesh.from_pydata(pos,[],fac);mesh.update()
 mesh.materials.append(mat)
 att=mesh.color_attributes.new(name='Col',type='BYTE_COLOR',domain='POINT')
 att.data.foreach_set('color',[a for row in col for a in row])
 ob=bpy.data.objects.new(key,mesh);sc.collection.objects.link(ob)
bpy.ops.export_scene.gltf(filepath=str(out/'grove.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE')
