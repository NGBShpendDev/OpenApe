"""Tidecourt • reusable practice sentinel and island sparring court."""
import bpy as b, sys
from pathlib import Path
from math import sin,cos,pi
from mathutils import Vector
root=Path(__file__).resolve().parents[2]
b.ops.wm.read_factory_settings(use_empty=True)
def material(name,rgb,metal=0,light=0):
 m=b.data.materials.new(name);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*rgb,1)
 p.inputs['Metallic'].default_value=metal
 if light:
  p.inputs['Emission Color'].default_value=(*rgb,1);p.inputs['Emission Strength'].default_value=light
 return m
teal=material('Verdigris',(.035,.18,.194),.16)
wood=material('Oiled cypress',(.27,.105,.046))
stone=material('Midnight slate',(.054,.092,.122))
grout=material('Obsidian',(.015,.022,.035))
gold=material('Old gold',(.83,.43,.095),.55)
flame=material('Sunstone',(1,.39,.052),0,2.1)
cloth=material('Crimson',(.49,.031,.024))
def finish(m,r=0):
 o=b.context.object;o.data.materials.append(m)
 if r:
  mod=o.modifiers.new('Reveals','BEVEL');mod.width=r;mod.segments=1
  b.ops.object.modifier_apply(modifier=mod.name)
 return o
def block(x,y,z,w,d,h,m,r=.02,a=0):
 b.ops.mesh.primitive_cube_add(size=1,location=(x,y,z))
 o=b.context.object;o.dimensions=(w,d,h)
 b.ops.object.transform_apply(location=False,rotation=False,scale=True)
 o.rotation_euler.z=a
 return finish(m,r)
def drum(z,r,h,m,x=0,y=0,n=32,front=False):
 b.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=h,location=(x,y,z),rotation=(pi/2 if front else 0,0,0))
 return finish(m,min(.022,h*.12))
def ring(z,r,w,m):
 b.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=w,major_segments=80,minor_segments=5,location=(0,0,z));finish(m)
def join(name):
 b.ops.object.select_all(action='DESELECT')
 for o in b.context.scene.objects:
  if o.type=='MESH' and o.name!='Sentinel':o.select_set(True);b.context.view_layer.objects.active=o
 b.ops.object.join()
 b.ops.object.origin_set(type='ORIGIN_CURSOR')
 b.ops.object.transform_apply(location=False,rotation=True,scale=True)
 b.context.object.name=name
# +Z in game is -Y in Blender.
drum(.095,.55,.19,stone);drum(.19,.44,.06,gold)
drum(.76,.147,1.16,wood,n=10)
for h in [.32,.39,.93,1.65]:drum(h,.21,.05,gold,n=12)
block(0,0,1.31,.72,.43,.79,teal,.085)
block(0,0,1.59,1.44,.31,.23,wood,.06)
for s in [-1,1]:
 block(.62*s,0,1.59,.13,.36,.31,gold)
 block(.54*s,0,1.28,.21,.28,.48,cloth,.055)
 block(.54*s,-.17,1.08,.23,.5,.26,wood,.05)
 block(.54*s,-.36,1.08,.24,.12,.26,gold)
 block(.225*s,0,2.14,.081,.11,.42,gold).rotation_euler.y=s*.56
drum(1.91,.274,.4,wood,n=10);drum(2.11,.327,.09,teal,n=12)
block(0,-.24,1.94,.37,.096,.082,flame)
for i,(radius,m) in enumerate([(.4,gold),(.352,cloth),(.257,grout),(.218,cloth),(.137,gold),(.088,flame)]):
 drum(1.36,radius,.045,m,0,-.243-.036*i,24,True)
join('Sentinel')
drum(-.54,13,.95,grout,n=96)
for i in range(-11,12):
 length=2*(12.1**2-i*i)**.5
 block(0,i,-.096,length,.992,.18,stone if i%3 else teal,.018)
for r in [1.85,2,4.8,8.1,11.1,11.3,12.1]:ring(-.008,r,.022 if r<10 else .052,gold)
for i in range(24):
 a=i*pi/12
 def tile(r,h,w,d,z,m,bev=.016):return block(r*sin(a),-r*cos(a),z,w,d,h,m,bev,a)
 tile(1.4,.03,.19,.86 if i%3==0 else .46,-.006,gold)
 tile(9.77,.024,.033,2.9,-.003,gold,.005)
 tile(11.9,.48,3.09,1.22,-.11,teal,.055)
 if i%2:continue
 for r,h,w,d,z,m in [(12,.64,1.13,1.13,.43,stone),(12,.12,1.19,1.19,.81,gold),(12,5,.67,.67,3.28,wood),(12,.25,1.07,1.07,5.76,gold),(12,.36,2.9,.96,6.03,teal),(11.52,2.7,.87,.05,4.2,cloth),(11.48,.092,.89,.04,3.03,gold),(11.26,.82,.48,.47,2.11,flame),(11.26,.12,.59,.56,2.57,gold),(11.26,.16,.59,.56,1.66,grout)]:
  tile(r,h,w,d,z,m)
 tile(11.47,.46,.46,.045,4.4,gold).rotation_euler.rotate_axis('Y',pi/4)
 tile(12,1.4,.87,.87,6.78,stone).rotation_euler.rotate_axis('Y',pi/4)
 # Recessed screens silhouette the rotating dummies against the sun.
 for j in (-1,1):
  b1=a+j*pi/24
  for z,w,h,m in [(2.42,3.17,4.84,teal),(4.9,3.21,.14,gold),(5.17,3.23,.42,wood),(1.0,3.22,.12,gold),(.36,3.22,.68,stone)]:
   block(12.2*sin(b1),-12.2*cos(b1),z,w,.26,h,m,.026,b1)
ring(1,12,.07,gold);ring(.46,12,.11,wood)
drum(.003,1.05,.028,teal,n=24);ring(.024,.7,.034,gold)
join('Tidecourt')
b.ops.export_scene.gltf(filepath=str(root/'art/tidecourt/court.glb'),export_animations=False)
s=b.context.scene;s.render.engine='CYCLES';s.cycles.samples=5
s.render.resolution_x=820;s.render.resolution_y=470
s.world=b.data.worlds.new('Dawn');s.world.color=(.47,.53,.63)
b.ops.object.light_add(type='SUN',rotation=(.5,-.5,.2));b.context.object.data.energy=3
b.ops.object.camera_add(location=(2,-6.4,2.75));s.camera=b.context.object
s.camera.rotation_euler=(Vector((0,0,1.26))-s.camera.location).to_track_quat('-Z','Y').to_euler()
s.render.filepath='/private/tmp/tidecourt/court.png';b.ops.render.render(write_still=True)
