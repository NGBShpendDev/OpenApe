"""Rebuild the ferry register and the three council standards, in metres.
Blender -b -t 3 --factory-startup --python blender/undertow.py
"""
import bpy as b, math as m
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parent.parent
b.ops.wm.read_factory_settings(use_empty=True)
def finish(name,hex,metal=0):
    mat=b.data.materials.new(name)
    mat.diffuse_color=tuple((int(hex[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
    mat.metallic=metal
    mat.roughness=.44
    mat.use_nodes=True
    shader=mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=mat.diffuse_color
    shader.inputs['Metallic'].default_value=metal
    shader.inputs['Roughness'].default_value=.44
    return mat
gold=finish('Hammered brass','eab660',.56)
oak=finish('Oiled cypress','61403a')
ink=finish('Tide script','412933')
parch=finish('Rag paper','ffdf99')
green=finish('Brackish enamel','168586',.25)
def block(loc,dims,mat,angle=0,tilt=0,r=.012):
    b.ops.mesh.primitive_cube_add(size=1,location=loc)
    o=b.context.object
    o.dimensions=dims
    b.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.rotation_euler=(tilt,angle,0)
    o.data.materials.append(mat)
    if r and min(dims)>.05:
        mod=o.modifiers.new('Worn edge','BEVEL')
        mod.width=min(r,min(dims)*.32);mod.segments=1
        b.ops.object.modifier_apply(modifier=mod.name)
    return o
def join(name):
    b.ops.object.select_all(action='DESELECT')
    for o in list(b.context.scene.objects):
        if o.name not in done:o.select_set(True)
    b.ops.object.join()
    o=b.context.object;o.name=name;done.add(name)
    b.ops.object.transform_apply(location=True,rotation=True,scale=True)
    return o
done=set()
block((0,0,.06),(.65,.53,.12),oak)
block((0,0,.155),(.48,.41,.085),gold)
block((0,0,.53),(.32,.32,.71),green)
for s in (-1,1):
    block((.16*s,-.16,.52),(.037,.037,.73),gold)
    block((0,-.167,.57),(.19,.03,.028),gold,s*.78)
block((0,0,.86),(.53,.42,.12),gold)
block((0,0,.96),(.97,.62,.083),oak,0,.39)
for s in (-1,1):
    a=-.16*s
    block((s*.249,0,1.03),(.52,.68,.05),green,a,.39)
    block((s*.233,-.018,1.08),(.45,.612,.06),parch,a,.39)
    for j in range(8):
        y=.166-j*.047
        block((s*.227,y,1.128+.411*y),(.26 if j%3 else .19,.009,.005),ink,a,.39,0)
    block((s*.23,.232,1.226),(.3,.015,.008),gold,a,.39,0)
block((0,-.087,1.067),(.036,.66,.012),gold,0,.39)
join('Folio')
for i,(color,name) in enumerate([('ac4040','Watch'),('209a93','Fleet'),('8362b1','Choir')]):
    cloth=finish(name,color)
    block((0,0,1.84),(.082,.082,3.68),oak)
    block((0,0,3.44),(1.67,.095,.088),gold)
    block((0,0,3.78),(.22,.19,.22),gold,.785)
    for j in range(-3,4):
        h=1.45-.14*abs(j)
        block((j*.181,-.075,3.4-h/2),(.183,.043,h),cloth)
        block((j*.181,-.1,3.43-h),(.182,.013,.035),gold)
    for s in (-1,1):
        block((0,-.12,2.8),(.64,.05,.062),gold,s*[.8,.33,1.23][i])
    for j in range(i+1):
        block(((j-i/2)*.16,-.122,3.18),(.082,.043,.082),parch,.79)
    join(name)
b.ops.object.select_all(action='SELECT')
b.ops.export_scene.gltf(filepath=str(root/'art/undertow.glb'),use_selection=True,export_animations=False,export_texcoords=False)
for o in b.context.scene.objects:
    if o.name!='Folio':o.hide_render=True
b.ops.object.light_add(type='AREA',location=(-1,-2,4))
b.context.object.data.energy=350
b.context.object.data.shape='DISK'
b.context.object.data.size=3
b.ops.object.camera_add(location=(1.4,-3.1,2.3))
cam=b.context.object
cam.rotation_euler=(Vector((0,0,.64))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens=87
sc=b.context.scene;sc.camera=cam
sc.world=b.data.worlds.new('Mire');sc.world.color=(.17,.23,.32)
sc.render.engine='CYCLES';sc.cycles.samples=6
sc.render.resolution_x=sc.render.resolution_y=480;sc.render.resolution_percentage=100
sc.render.filepath=str(root/'previews/undertow/folio.png')
b.ops.render.render(write_still=True)
