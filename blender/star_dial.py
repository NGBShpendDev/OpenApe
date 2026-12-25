"""Rebuild the shared road observatory with Blender in background mode."""
import bpy as b
import math as m
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
b.ops.wm.read_factory_settings(use_empty=True)
def mat(name,color,metal=0,light=0):
    a=b.data.materials.new(name)
    a.diffuse_color=(*color,1)
    a.metallic=metal
    a.roughness=.33 if metal else .73
    a.use_nodes=True
    p=a.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value=(*color,1)
    p.inputs["Metallic"].default_value=metal
    p.inputs["Roughness"].default_value=a.roughness
    if light:
        a.use_nodes=True
        p=a.node_tree.nodes.get('Principled BSDF')
        p.inputs['Emission Color'].default_value=(*color,1)
        p.inputs['Emission Strength'].default_value=light
    return a
stone=mat('Patinated basalt',(.045,.114,.126))
gold=mat('Sun brass',(.78,.395,.084),.58)
star=mat('Cold starlight',(.074,.93,.72),0,2.7)
def finish(material,bevel=0):
    o=b.context.object
    o.data.materials.append(material)
    if bevel:
        mod=o.modifiers.new('Edge','BEVEL')
        mod.width=bevel
        mod.segments=1
        b.ops.object.modifier_apply(modifier=mod.name)
    return o
def drum(z,h,r,s,ma,n=8):
    b.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=s,depth=h,location=(0,0,z))
    return finish(ma,.017)
def bead(x,y,z,r,h,ma):
    b.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1,location=(x,y,z))
    o=finish(ma)
    o.scale=(r,r,h)
for args in [(-.025,.48,.73,.72,stone),(.23,.09,.71,.65,gold),(.36,.2,.61,.43,stone),
             (.49,.075,.45,.45,gold),(.74,.45,.41,.35,stone),(.94,.09,.44,.45,gold),
             (1.055,.16,.46,.58,stone),(1.16,.08,.58,.58,gold),(1.21,.04,.45,.42,star)]:
    drum(*args)
for i in range(8):
    a=(i+.5)*m.pi/4
    x,y=m.cos(a),m.sin(a)
    bead(x*.36,y*.36,.72,.108,.21,gold)
    bead(x*.434,y*.434,.72,.055,.096,star)
    bead(x*.52,y*.52,1.27,.06,.15,gold)
for i,(r,a) in enumerate([(.64,0),(.56,1.19),(.47,2.17)]):
    b.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=.039 if not i else .024,major_segments=40,minor_segments=6,location=(0,0,1.91),rotation=(m.pi/2,.21,a))
    finish(gold)
for i in range(16):
    a=i*m.pi/8
    bead(.654*m.sin(a),0,1.91+.654*m.cos(a),.055,.085 if i%4 else .145,star if i%4==0 else gold)
bead(0,0,1.91,.236,.41,star)
b.ops.object.select_all(action='SELECT')
b.ops.object.join()
o=b.context.object
b.ops.object.origin_set(type='ORIGIN_CURSOR')
b.ops.object.transform_apply(location=True,rotation=True,scale=True)
o.name='Daykeeper'
b.ops.object.editmode_toggle()
b.ops.mesh.select_all(action='SELECT')
b.ops.mesh.normals_make_consistent(inside=False)
b.ops.object.editmode_toggle()
b.ops.export_scene.gltf(filepath=str(root/'art/chronicle/dial.glb'),use_selection=True,export_format='GLB')
sc=b.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=4
sc.render.resolution_x=sc.render.resolution_y=512
sc.world=b.data.worlds.new('Night')
sc.world.color=(.065,.088,.105)
for loc,power in [((-3,-4,5),620),((2,3,5),820)]:
    b.ops.object.light_add(type='AREA',location=loc)
    light=b.context.object
    light.data.energy=power
    light.data.size=3
    light.rotation_euler=(Vector((0,0,1))-light.location).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add(location=(2,-5.4,3.3))
sc.camera=b.context.object
sc.camera.rotation_euler=(Vector((0,0,1.31))-sc.camera.location).to_track_quat('-Z','Y').to_euler()
sc.camera.data.lens=64
sc.render.filepath=str(root/'previews/star-dial.png')
b.ops.render.render(write_still=True)
