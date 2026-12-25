"""Blender 5.3 background build. Optional -- /path/to/proof.png.
Artist axes: X right, Z up, -Y into the camera. Export in metre units.
"""
from pathlib import Path
from mathutils import Vector
from math import sin, cos, pi, tau
import bpy, sys

base=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)

# Recover the flared silhouette of a Meshy sculpt by sampling its hull
# across the flight axis. Preserve both broad lobes and offset tips.
def section(name,axis,across):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.import_scene.gltf(filepath=str(base/'starters'/(name+'.glb')))
    obj=max((o for o in bpy.context.selected_objects if o.type=='MESH'),key=lambda o:len(o.data.vertices))
    pts=[obj.matrix_world@v.co for v in obj.data.vertices]
    low=min(p[axis] for p in pts)
    span=max(p[axis] for p in pts)-low
    bounds=[]
    for j in range(33):
        x=low+(j+.5)*span/33
        values=[]
        for e in obj.data.edges:
            a,b=[pts[i] for i in e.vertices]
            if min(a[axis],b[axis])<x<=max(a[axis],b[axis]):
                values.append(a.lerp(b,(x-a[axis])/(b[axis]-a[axis]))[across])
        bounds.append((max(values)-min(values)) if values else 0)
    high=max(bounds)
    assert high>0
    def sample(t):
        f=min(31.999,32*t);i=int(f)
        return .29+.71*(bounds[i]+(f-i)*(bounds[i+1]-bounds[i]))/high
    return sample

# Eclipse 8f79-b78fa78812b7, Inferno a0df-83027239b78e,
# Glacier ad81-8e713db04199 and Gothic Shield a64d-384a8a978f9a.
orb=section('source/eclipse',0,2)
flame=section('source/inferno',0,2)
rime=section('source/glacier',2,0)
crest=section('meshy-8a978f9a',2,0)
for o in list(bpy.context.scene.objects):bpy.data.objects.remove(o,do_unlink=True)

objects=[];points=[];faces=[];uv=[];mask=[]
def ribbon(path,width,profile,n=16,phase=0):
    # Two raised ridges and a wide translucent edge. The shader uses
    # light, reflection, phase and coverage independently.
    for i in range(n+1):
        t=i/n
        p=Vector(path(t))
        d=(Vector(path(t+.001))-Vector(path(t-.001))).normalized()
        b=Vector((0,-1,0)).cross(d).normalized()
        z=d.cross(b)
        w=width*profile(t)*(.009+sin(pi*t)**.6)
        for k,(x,y,light,hot,alpha) in enumerate([(-1,0,.09,0,0),(-.72,.09,.35,.3,.45),
                (-.63,.08,.11,0,.11),(-.16,.19,.71,.21,.58),(.02,.35,1,1,.98),
                (.18,.1,.38,.27,.61),(.41,0,.09,0,0)]):
            j=len(points)
            points.append(p+(x*b+y*z)*w)
            mask.append((light,hot,phase,alpha))
            uv.append((t,k/6))
            if i and k: faces.append((j-8,j-7,j,j-1))
def save(name):
    m=bpy.data.meshes.new(name)
    m.from_pydata(points,[],faces);m.update()
    assert not m.validate()
    tex=m.uv_layers.new()
    for loop in m.loops: tex.data[loop.index].uv=uv[loop.vertex_index]
    col=m.color_attributes.new(name='Heat',domain='POINT',type='BYTE_COLOR')
    for c,value in zip(col.data,mask):c.color=value
    o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);objects.append(o)
    print(name,len(faces)*2,'triangles')
    points.clear();faces.clear();uv.clear();mask.clear()

# Arcane. A segment of a broken astrolabe with a parallax orbit.
for j in range(2):
    def orbit(t):
        a=(t-.5)*(2.36-.33*j)+j*.13
        r=.84+.14*j+.08*t
        return (r*sin(a),.34*sin(t*tau+.72*j),r*cos(a))
    ribbon(orbit,.112 if not j else .033,orb,24,j*.5)
for i in range(3):
    a=(i-1)*.56
    ribbon(lambda t:((.77+.51*t)*sin(a+.12*t),-.16*t,(.77+.51*t)*cos(a+.12*t)),.081,rime,8,.22*i)
# Narrow filaments lift away from the primary edge as it cools.
ribbon(lambda t:(1.06*sin(2*t-1),.34*cos(5*t),1.06*cos(2*t-1)),.032,orb,11,.94)
save('Meridian')

# Staff. A long splintering cleave with backward-hooked burrs.
ribbon(lambda t:(1.36*t,.27*sin(4*t),.55*sin(t*pi*.9)-.18*t),.205,crest,23)
for i in range(4):
    a=.16+i*.15
    ribbon(lambda t:(1.36*a+.21*t+.15*t*t,.29*sin(4*a)-.3*t,
           .55*sin(a*pi*.9)-.18*a+(.48-.065*i)*t-.31*t*t),.087,flame,11,.22*i)
ribbon(lambda t:(1.46*t,-.21*sin(4*t),.36*sin(pi*t)-.24*t),.04,crest,9,.92)
save('Burr')

# Elements. Jagged glacial fault and twisting thermal column.
for i in [-1,0,1]:
    ribbon(lambda t:(i*.44*t+.075*t*t,.12*sin(5*t+i),t*(1.28-.56*abs(i))),.156,rime,13,.29*abs(i))
    ribbon(lambda t:(i*.54*t-.16*t*t,.18*t,t*(.93-.56*abs(i))),.036,rime,9,.62)
ribbon(lambda t:(-.36+.53*t,.14*sin(8*t),.39+.46*t+.13*sin(pi*t)),.055,rime,8,.9)
save('Fissure')
for i in range(4):
    a=i*tau/4
    ribbon(lambda t:((.24+.14*t)*sin(4.3*t+a)*t,t*.31*cos(4.3*t+a),t*(1.35-.15*i)),
           .24-.033*i,flame,19,i/4)
ribbon(lambda t:(.38*sin(5*t)*t,.32*cos(5*t)*t,1.54*t),.071,flame,11,.98)
save('Thermal')

# Warden. A leaded lancet window that opens out from its central mullion.
for side in [-1,1]:
    ribbon(lambda t:(side*.39*(1-t**4),-.14*sin(t*pi),1.29*t),.089,crest,16)
    ribbon(lambda t:(side*.36*sin(t*pi),.1*sin(t*pi),.28+.75*t),.062,crest,15,.31)
    ribbon(lambda t:(side*.36*t,0,.63-.32*t+.17*t*t),.043,crest,9,.56)
ribbon(lambda t:(0,-.18,1.33*t),.062,rime,14,.2)
ribbon(lambda t:(.17*sin(t*tau),-.29,.32+.75*t),.033,crest,10,.93)
save('Sanctum')

# Sky. Individually swept vanes on an offset, curved rachis.
for i in range(6):
    ribbon(lambda t:((1.32-.143*i)*t,-.46*t*t+.07*i*t,(.98-.15*i)*t*t-.21*t),
           .124-.011*i,crest,14,i/7)
ribbon(lambda t:(1.47*t,.22*sin(pi*t),.93*t*t-.12*t),.044,flame,19,.26)
ribbon(lambda t:(1.49*t,-.36*t,.69*t*t-.29*t),.041,crest,9,.94)
save('Remige')
bpy.ops.export_scene.gltf(filepath=str(base.parent/'art/ultimate-wakes.glb'),export_format='GLB',
    export_materials='NONE',export_normals=False,export_vertex_color='ACTIVE',export_all_vertex_colors=True,
    export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression')
if '--' in sys.argv:
    colors=[(.32,.58,1),(1,.54,.11),(.16,.72,1),(1,.19,.04),(.12,1,.62),(.68,.32,1)]
    for i,o in enumerate(objects):
        m=bpy.data.materials.new(o.name);m.use_nodes=True
        nodes=m.node_tree.nodes
        emit=nodes.new('ShaderNodeEmission');emit.inputs[0].default_value=(*colors[i],1)
        light=nodes.new('ShaderNodeVertexColor');light.layer_name='Heat'
        sep=nodes.new('ShaderNodeSeparateColor')
        gain=nodes.new('ShaderNodeMath');gain.operation='MULTIPLY';gain.inputs[1].default_value=4
        for a,b in [(light.outputs[0],sep.inputs[0]),(sep.outputs[0],gain.inputs[0]),(gain.outputs[0],emit.inputs[1]),(emit.outputs[0],nodes.get('Material Output').inputs[0])]:
            m.node_tree.links.new(a,b)
        o.data.materials.append(m)
        o.location=((i%3-1)*2.33-(.63 if i in [1,5] else 0),0,(.46 if i<3 else -1.68))
    bpy.ops.object.camera_add(location=(0,-15,2),rotation=(1.44,0,0))
    scene=bpy.context.scene;scene.camera=bpy.context.object
    scene.camera.data.type='ORTHO';scene.camera.data.ortho_scale=7.3
    scene.render.engine='CYCLES';scene.cycles.samples=2;scene.cycles.use_denoising=False
    scene.render.resolution_x=810;scene.render.resolution_y=478;scene.render.resolution_percentage=100
    scene.render.filepath=sys.argv[sys.argv.index('--')+1]
    bpy.ops.render.render(write_still=True)
