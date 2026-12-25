"""Wayfarers' house for the four outposts. Run with Blender -b --factory-startup -P blender/village.py."""
from pathlib import Path
from math import atan2, hypot, pi
from mathutils import Euler, Vector
import bpy, random

out=Path(__file__).resolve().parent.parent/'art'/'world'
rng=random.Random(249)
bpy.ops.wm.read_factory_settings(use_empty=True)
def material(name,map_name=None,lit=False):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    nodes=m.node_tree.nodes
    shader=nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value=.86
    if map_name:
        image=nodes.new('ShaderNodeTexImage')
        image.image=bpy.data.images.load(str(out/map_name))
        m.node_tree.links.new(image.outputs[0],shader.inputs['Base Color'])
    if lit:
        shader.inputs['Emission Color'].default_value=(1,.38,.07,1)
        shader.inputs['Emission Strength'].default_value=1.75
    return m
timber=material('Bog oak','det_planks.jpg')
roof=material('Slates','det_mud.jpg')
plaster=material('Limewash')
light=material('Rushlight',lit=True)
# Author parts in metres with the entrance facing Blender -Y (game +Z).
parts={}
def block(m,c,d,tone=1,rot=(0,0,0),bevel=False):
    vs,fs,paint=parts.setdefault((m,bevel),([],[],[]))
    n=len(vs); mat=Euler(rot).to_matrix()
    for z in (-.5,.5):
        for x,y in ((-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)):
            vs.append(Vector(c)+mat@Vector((x*d[0],y*d[1],z*d[2])))
            paint.append((*((tone,)*3 if isinstance(tone,(float,int)) else tone),1))
    fs.extend([tuple(n+i for i in face) for face in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]])
def beam(x,z,u,v,y,w=.16):
    block(timber,((x+u)/2,y,(z+v)/2),(hypot(u-x,v-z)+.08,w,w),.49,(0,-atan2(v-z,u-x),0),True)
block(plaster,(0,0,1.97),(5.35,4.86,3.9),(.45,.32,.21))
for i in range(14):
    block(plaster,(0,0,3.92+.1+i*.2),(5.3-i*.387,4.84,.205),(.38,.25,.16))
for s in (-1,1):
    for i in range(2):
        for j in range(8):
            tone=rng.uniform(.1,.17)
            block(plaster,((j-3.5)*.70,s*2.46,i*.295+.1),(.69,.28,.293),(tone,tone*.93,tone*.86),bevel=True)
            block(plaster,(s*2.66,(j-3.5)*.58,i*.295+.1),(.33,.57,.293),(tone,tone*.93,tone*.86),bevel=True)
    # Half timbers and attic braces.
    for i in (-2.64,-.87,.87,2.64):
        block(timber,(i,s*2.44,2),(.23,.24,4),.39,bevel=True)
    for i in [-1.05,1.05]:
        block(timber,(s*2.67,i,1.99),(.2,.17,3.95),.33)
    for i in [.68,3.11,3.98]:
        block(timber,(s*2.67,0,i),(.2,5.1,.21),.32)
        block(timber,(0,s*2.47,i),(5.54,.22,.22),.31)
    for a in (-1,1):
        beam(2.63*a,3.19,1.78*a,3.92,s*2.51)
        beam(1.97*a,4,.03*a,5.55,s*2.5)
        beam(3.15*a,3.61,0,6.88,s*2.97,.23)
    beam(0,4,0,6.76,s*2.52)
    # Layered laps of irregular roof tiles.
    slope=atan2(3.22,3.12)
    block(timber,(s*1.56,0,5.23),(4.5,5.87,.18),.34,(0,s*slope,0))
    for i in range(10):
        for j in range(9):
            x=3.12-i*.325; z=6.98-1.032*x
            tone=rng.uniform(.46,.85)
            block(roof,(s*x,(j-4)*.667+.038*(-1)**i,z+rng.uniform(-.02,.017)),
                  (rng.uniform(.575,.653),.659,.128),(tone*.67,tone*.85,tone),(0,s*(slope+.096),0),True)
    # Two mullioned windows each side, flared frame and narrow sill.
    for x in (-1.74,1.74):
        for angle,y in [(0,s*2.45),(pi/2,s*2.68)]:
            def detail(m,a,b,z,w,d,h,t):
                c=(x+a,y+s*b,z) if not angle else (y+s*b,x+a,z)
                block(m,c,(w,d,h),t,(0,0,angle))
            detail(light,0,.012,2.04,.92,.044,1.31,.3)
            for a in [-.52,0,.52]:
                detail(timber,a,.074,2.03,.092,.13,1.56,.31)
            for z in (1.33,2.05,2.77):
                detail(timber,0,.078,z,1.19,.132,.105,.31)
            detail(timber,0,.119,1.28,1.34,.34,.137,.52)
    for i in range(6):
        block(timber,((i-2.5)*.246,s*2.48,1.29),(.24,.12,2.6),rng.uniform(.61,.95))
    for i in (.48,2.19):
        block(timber,(0,s*2.57,i),(1.45,.11,.154),.34)
    beam(-.69,.5,.69,2.15,s*2.57,.13)
    block(timber,(0,2.82*s,2.96),(2.56,1.1,.13),.54,(s*-.28,0,0),True)
    for i in [-1,1]:
        block(timber,(i*.92,3.19*s,1.44),(.139,.151,2.91),.44,bevel=True)
    block(plaster,(0,s*2.94,.072),(2.27,.83,.195),(.23,.21,.19),bevel=True)
    block(light,(0,s*2.47,5.85),(.59,.08,.59),.33,(0,.7854,0))
    for a in (-1,1):
        beam(a*.51,5.85,0,6.36,2.5*s,.09)
        beam(a*.51,5.85,0,5.34,2.5*s,.09)
block(timber,(0,0,7.03),(.27,6.29,.22),.47,bevel=True)
for i in range(10):
    a=rng.uniform(.12,.2)
    block(plaster,(1.61,.89,4.85+.256*i),(.74,.75,.254),(a,a*.92,a*.79),bevel=True)
for i in [7.33,7.52]:
    block(plaster,(1.61,.89,i),(.91,.92,.165),(.089,.078,.069),bevel=True)
for (m,b), (v,f,paint) in parts.items():
    me=bpy.data.meshes.new(m.name)
    me.from_pydata(v,[],f); me.update()
    colors=me.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
    for j,c in enumerate(paint):colors.data[j].color=c
    me.color_attributes.active_color=colors
    uv=me.uv_layers.new()
    for poly in me.polygons:
        coords=[me.vertices[k].co for k in poly.vertices]
        aa,bb=coords[1]-coords[0],coords[-1]-coords[0]
        for idx,p in zip(poly.loop_indices,coords):
            delta=p-coords[0]
            uv.data[idx].uv=(delta.dot(aa.normalized())*.41,delta.dot(bb.normalized())*.41)
    obj=bpy.data.objects.new(m.name,me); me.materials.append(m)
    bpy.context.collection.objects.link(obj)
    if b:
        modifier=obj.modifiers.new('Worn edges','BEVEL')
        modifier.width=.017;modifier.segments=1
bpy.ops.export_scene.gltf(filepath=str(out/'wayhouse.glb'),export_apply=True,export_meshopt_compression_enable=True,export_vertex_color='ACTIVE',export_format='GLB')
# Preview the exported vertex colours in Cycles. This is material-only
# display setup after the GLB export, so it can't bake the tint twice.
for m in (timber,roof,plaster):
    nodes=m.node_tree.nodes
    base=nodes.get('Principled BSDF').inputs['Base Color']
    color=nodes.new('ShaderNodeVertexColor')
    color.layer_name='Tint'
    if base.is_linked:
        mix=nodes.new('ShaderNodeMixRGB')
        mix.blend_type='MULTIPLY'
        mix.inputs[0].default_value=1.
        m.node_tree.links.new(base.links[0].from_socket,mix.inputs[1])
        m.node_tree.links.new(color.outputs[0],mix.inputs[2])
        m.node_tree.links.new(mix.outputs[0],base)
    else:
        m.node_tree.links.new(color.outputs[0],base)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=3
scene.world=bpy.data.worlds.new('Cloud')
scene.world.color=(.56,.61,.66)
bpy.ops.object.light_add(type='SUN',rotation=(.85,-.31,-.19))
bpy.context.object.data.energy=2.5
bpy.ops.object.camera_add(location=(8.6,-16.7,8.2))
scene.camera=bpy.context.object
scene.camera.rotation_euler=(Vector((0,0,3.6))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.render.resolution_x=scene.render.resolution_y=650
scene.render.filepath=str(Path(__file__).with_name('Wayhouse.png'))
bpy.ops.render.render(write_still=True)
