"""Blender 5.3. Bulk export of the second, short-lived contact layer.
Run with -- /tmp/flow.png to render the light masks. Local X follows travel,
+Z is height and -Y faces the camera. The game supplies tint and timing.
"""
from pathlib import Path
from math import sin,cos,pi,tau
import sys,runpy
import bpy
from mathutils import Vector

base=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
# Derive profiles from the original Meshy sculpts instead of importing their
# full materials and high-poly interiors into combat.
def profile(file,axis,across):
    bpy.ops.import_scene.gltf(filepath=str(base/'starters'/(file+'.glb')))
    o=max((m for m in bpy.context.selected_objects if m.type=='MESH'),key=lambda m:len(m.data.vertices))
    pts=[o.matrix_world@v.co for v in o.data.vertices]
    lo=min(p[axis] for p in pts)
    span=max(p[axis] for p in pts)-lo
    samples=[]
    for j in range(25):
        plane=lo+span*(j+.5)/25
        cut=[]
        for e in o.data.edges:
            a,b=[pts[i] for i in e.vertices]
            if min(a[axis],b[axis])<plane<=max(a[axis],b[axis]):
                cut.append(a.lerp(b,(plane-a[axis])/(b[axis]-a[axis]))[across])
        samples.append(max(cut)-min(cut) if cut else 0)
    scale=max(samples)
    assert scale>0
    def width(t):
        x=t*23.999;i=int(x)
        return (samples[i]+(samples[i+1]-samples[i])*(x-i))/scale
    return width

# Inferno 83027239b78e, Glacier 8e713db04199, kite shield 384a8a978f9a
orb=profile('source/eclipse',0,2)
fire=profile('source/inferno',0,2)
ice=profile('source/glacier',2,0)
shield=profile('meshy-8a978f9a',2,0)
for obj in list(bpy.context.scene.objects): bpy.data.objects.remove(obj,do_unlink=True)
objects=[];vertices=[];faces=[];mask=[];uv=[]

def save(name):
    m=bpy.data.meshes.new(name)
    m.from_pydata(vertices,[],faces);m.update()
    assert not m.validate()
    tex=m.uv_layers.new()
    for loop in m.loops: tex.data[loop.index].uv=uv[loop.vertex_index]
    attr=m.color_attributes.new(name='Radiance',domain='POINT',type='BYTE_COLOR')
    for value,channels in zip(attr.data,mask): value.color=channels
    obj=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(obj)
    objects.append(obj)
    print(name,len(faces)*2,'triangles')
    vertices.clear();faces.clear();mask.clear();uv.clear()

# Sweep an asymmetric bevel with a central reflection and a translucent lip.
def trail(path,w,source,n=24,phase=0,flex=0):
    for j in range(n+1):
        t=j/n
        center=Vector(path(t))
        tangent=(Vector(path(t+.001))-Vector(path(t-.001))).normalized()
        across=Vector((0,-1,0)).cross(tangent).normalized()
        depth=tangent.cross(across)
        width=w*(.012+sin(pi*t)**.64)*(.44+.56*source(t))
        for k,(x,y,v,a) in enumerate([(-1,0,.1,0),(-.57,.23,.24,.24),(-.18,.35,.45,.73),
                                      (.06,.26,1,1),(.21,.06,.64,.78),(.36,0,.13,0)]):
            i=len(vertices)
            vertices.append(center+width*(x*across+y*depth))
            mask.append((v,phase,flex*t*t,a))
            uv.append((t,k/5))
            if j and k: faces.append((i-7,i-6,i,i-1))

# Slipstream with a separated counter-edge.
trail(lambda t:(2*t-1,.23*sin(t*pi),.17*sin(t*t*pi)),.3,shield)
trail(lambda t:(1.64*t-.84,-.06,-.34+.47*t*t),.049,shield,17)
save('Edge')
# Three hot tendrils for convection, water and updrafts.
for i in range(3):
    trail(lambda t:(t*(.78+.11*i),.22*sin(5*t+i)*t,.15*sin(6*t+i*.67)*t+.11*i*t+.32*t**3),.17-.052*i,fire,17)
save('Jet')
# Shards held together at the point of fracture.
for i in range(3):
    trail(lambda t:(t*(1-.16*i),.16*i*t,.045*t*t-.22*i*t),.18-.04*i,ice,11)
save('Fracture')
# Concentric shield edges, open around the striking surface.
for i in range(2):
    trail(lambda t:((1-i*.19)*sin(3.54*(t-.5)),.14*cos(t*tau),(.89-i*.19)*cos(3.54*(t-.5))),.22-.12*i,shield,23)
save('Brace')
# A three-dimensional orbital arc, curving through the screen plane.
trail(lambda t:(cos(t*4.5),.24*sin(t*tau),sin(t*4.5)),.19,fire,32)
trail(lambda t:(.81*cos(t*3.9),.14*cos(t*tau),.81*sin(t*3.9)),.061,ice)
save('Orbit')
# Low-cost hot splinter for the shared debris pool. Long axis maps to +Z.
for j in range(5):
    t=j/4
    w=(.035+sin(pi*t)**.81)*(.52+.76*ice(t))
    for i in range(4):
        vertices.append((w*cos(i*pi/2),1-2*t,w*sin(i*pi/2)))
        mask.append(((.23+.77*t)*(.68 if i%2 else 1),)*3+(.24+.76*t,))
        uv.append((t,i/3))
        if j:
            a=j*4+i;b=j*4+(i+1)%4
            faces.append((a-4,b-4,b,a))
save('Splinter')
runpy.run_path(str(base/'contact_facets.py'))['sculpt'](trail,save,fire,ice,shield,orb)
bpy.ops.export_scene.gltf(filepath=str(base.parent/'art/strike-flow.glb'),export_format='GLB',
    export_materials='NONE',export_normals=False,export_vertex_color='ACTIVE',export_all_vertex_colors=True,
    export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression')
if '--' in sys.argv:
    for i,obj in enumerate(objects):
        mat=bpy.data.materials.new(obj.name);mat.use_nodes=True
        nodes=mat.node_tree.nodes
        emit=nodes.new('ShaderNodeEmission')
        rgb=nodes.new('ShaderNodeVertexColor');rgb.layer_name='Radiance'
        emit.inputs[0].default_value=(*[(1,.49,.07),(1,.18,.02),(.17,.57,1),(.07,.86,.58),(.36,.46,1),(1,.78,.4),(1,.15,.02),(.16,.7,1),(.36,.81,1),(1,.71,.14),(1,.5,.18),(.6,.29,1)][i],1)
        mult=nodes.new('ShaderNodeMath');mult.operation='MULTIPLY';mult.inputs[1].default_value=3
        for out,inp in [(rgb.outputs[0],mult.inputs[0]),(mult.outputs[0],emit.inputs[1]),(emit.outputs[0],nodes.get('Material Output').inputs[0])]:
            mat.node_tree.links.new(out,inp)
        obj.data.materials.append(mat)
        obj.location=((i%3-1)*2.6-(.48 if i in (1,2) else 0),0,1.13 if i<3 else (-1.54 if i==3 else -1))
        if i>=6:
            obj.location=((i%3-1)*2.6-(.48 if i!=11 else 0),0,-3.1 if i<9 else -4.78)
        if i==5: obj.rotation_euler.z=1.1;obj.scale=(.14,1,.15)
    bpy.ops.object.camera_add(location=(0,-15,-.86),rotation=(1.505,0,0))
    scene=bpy.context.scene;scene.camera=bpy.context.object
    scene.camera.data.type='ORTHO';scene.camera.data.ortho_scale=8
    scene.render.engine='CYCLES';scene.cycles.samples=3;scene.cycles.use_denoising=False
    scene.render.resolution_x=780;scene.render.resolution_y=752;scene.render.resolution_percentage=100
    scene.render.filepath=sys.argv[sys.argv.index('--')+1]
    bpy.ops.render.render(write_still=True)
