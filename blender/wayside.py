"""Open-sided wayside shrines. Shared one-piece bronze and bluestone frame for Votives.glb.
Run with Blender in background mode. Foundation extends below the sampled terrain."""
from pathlib import Path
import bpy as b, bmesh
from math import pi,cos,sin
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
def mat(name,c,metal):
    m=b.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes['Principled BSDF'].inputs
    p['Base Color'].default_value=(*c,1)
    p['Metallic'].default_value=metal
    p['Roughness'].default_value=.39 if metal else .68
    return m
stone=mat('Dressed basalt',(.066,.083,.102),0)
brass=mat('Chased bronze',(.66,.34,.093),.64)
parts=[]
def piece(m,r,h,x,z,t=None,n=8,y=0,angle=0):
    b.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if t is None else t,depth=h,location=(x,y,z),rotation=(0,angle,pi/n))
    o=b.context.object
    o.data.materials.append(m)
    mod=o.modifiers.new('Edge wear','BEVEL')
    mod.width=min(r*.14,h*.14,.037)
    mod.segments=1
    b.ops.object.modifier_apply(modifier=mod.name)
    parts.append(o)
def brace(a,z,c,h,r,m):
    from math import atan2,hypot
    piece(m,r,hypot(c-a,h-z),(a+c)/2,(z+h)/2,angle=atan2(c-a,h-z))
for z,r,t,h,m in [(-.22,1.72,1.72,.47,stone),(.06,1.72,1.49,.14,stone),(.15,1.49,1.48,.07,brass),(.21,1.45,1.3,.11,stone)]:
    piece(m,r,h,0,z,t,16)
for k in (-1,1):
    x=1.58*k
    piece(stone,.36,1.43,x,.24,.29)
    piece(brass,.33,.15,x,.96)
    piece(stone,.24,3.22,x,2.63,.18)
    for z in (1.21,3.74,4.05):piece(brass,.25,.09,x,z)
    piece(stone,.34,.86,x,4.51,.16)
    piece(brass,.19,.6,x,5.2,.007)
    brace(x,4.24,0,5.43,.232,stone)
    brace(x,4.51,0,5.68,.068,brass)
    brace(x,3.46,.65*k,4.78,.066,brass)
    for y in (-.22,.22):
        piece(brass,.052,2.42,x,2.5,n=5,y=y)
piece(brass,.26,.31,0,5.23)
piece(stone,.29,.38,0,5.53,.23)
piece(brass,.21,.56,0,5.96,.01)
b.ops.object.select_all(action='SELECT')
b.ops.object.join()
o=b.context.object;o.name='Wayside'
b.ops.object.origin_set(type='ORIGIN_CURSOR')
b.ops.object.transform_apply(location=True,rotation=True,scale=True)
b.ops.object.mode_set(mode='EDIT')
b.ops.mesh.select_all(action='SELECT')
b.ops.mesh.normals_make_consistent(inside=False)
b.ops.uv.smart_project(angle_limit=1.1,island_margin=.001)
b.ops.object.mode_set(mode='OBJECT')
print(o.dimensions,len(o.data.uv_layers),sum(len(p.vertices)-2 for p in o.data.polygons))
b.ops.export_scene.gltf(filepath=str(root/'art/pilgrimage/wayside.glb'),export_format='GLB',export_animations=False)
s.render.engine='CYCLES'
s.cycles.samples=4
s.render.resolution_x=420;s.render.resolution_y=520
s.world=b.data.worlds.new('Overcast')
s.world.color=(.23,.22,.22)
b.ops.object.light_add(type='AREA',location=(3,-4,7))
a=b.context.object;a.data.energy=610;a.data.size=4
aim=Vector((0,0,2.8))
a.rotation_euler=(aim-a.location).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add(location=(3,-11,5))
s.camera=b.context.object
s.camera.rotation_euler=(aim-s.camera.location).to_track_quat('-Z','Y').to_euler()
s.render.filepath='/private/tmp/wayside.png'
b.ops.render.render(write_still=True)
