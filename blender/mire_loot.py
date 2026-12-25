"""Blender 5.3 background export. One shared lantern frame and a tintable crystal."""
import bpy
from pathlib import Path
from math import sin,cos,pi,tau
bpy.ops.wm.read_factory_settings(use_empty=True)
def finish(name,rgb,metal):
    o=bpy.context.object
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*rgb,1)
    m.metallic=metal
    m.roughness=.29
    o.data.materials.append(m)
    o.name=name
    return o
def stone():
    rings=[(.02,-.33),(.192,-.025),(.185,.073),(.072,.255)]
    vs=[(r*cos(a*tau/6),r*sin(a*tau/6),h) for r,h in rings for a in range(6)]
    faces=[(j*6+i,j*6+(i+1)%6,(j+1)*6+(i+1)%6,(j+1)*6+i) for j in range(3) for i in range(6)]
    faces+=[tuple(reversed(range(6))),tuple(range(18,24))]
    mesh=bpy.data.meshes.new('Stone')
    mesh.from_pydata(vs,[],faces)
    o=bpy.data.objects.new('Stone',mesh)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o
    finish('Heart',(1,1,1),.24)
stone()
frame=[]
for z,r in [(-.38,.07),(-.31,.105),(.286,.104),(.338,.065)]:
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=.02,major_segments=20,minor_segments=6,location=(0,0,z))
    frame.append(bpy.context.object)
for s in (-1,1):
    bpy.ops.mesh.primitive_cone_add(vertices=6,radius1=.082 if s==1 else 0,radius2=0 if s==1 else .082,depth=.16,location=(0,0,s*.407))
    frame.append(bpy.context.object)
for i in range(4):
    a=(i+.5)*pi/2
    for z,r,w,l,tilt in [(.17,.189,.038,.209,-.73),(-.159,.19,.042,.239,.61),(.025,.29,.05,.139,.3)]:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,location=(r*cos(a),r*sin(a),z))
        o=bpy.context.object
        o.scale=(w,w*1.5,l)
        o.rotation_euler=(0,tilt,a)
        frame.append(o)
bpy.ops.object.select_all(action='DESELECT')
for o in frame:o.select_set(True)
bpy.context.view_layer.objects.active=frame[0]
bpy.ops.object.join()
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
finish('Gilt',(.98,.55,.15),.63)
dest=Path(__file__).resolve().parents[1]/'art'/'armory'/'loot.glb'
bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',export_animations=False,export_cameras=False,export_lights=False)
