"""Lantern Mire processional standards. +X goes toward the road, Z up.
Build in a separate Blender process, never modifies the abbey kit.
"""
from math import pi,tau,sin,cos
from mathutils import Vector as V
from pathlib import Path
from random import Random
import bpy,bmesh

root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
random=Random(386)
materials=[]
for name,metal,rough in [('Ormolu',.66,.39),('Saffron',.14,.29),('Laurel',0,.76),('Silk',.08,.67)]:
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    bsdf=m.node_tree.nodes['Principled BSDF'].inputs
    bsdf['Base Color'].default_value=(1,1,1,1)
    bsdf['Metallic'].default_value=metal
    bsdf['Roughness'].default_value=rough
    if name=='Saffron':
        bsdf['Emission Color'].default_value=(1,.41,.063,1)
        bsdf['Emission Strength'].default_value=2
    materials.append(m)
brass=(.63,.26,.052)
light=(.97,.6,.155)
iron=(.052,.091,.092)
glass=(1,.5,.14)
thread=(.018,.164,.173)
leaf=(.065,.225,.09)

def begin():
    global bm,colors
    bm=bmesh.new()
    colors=bm.verts.layers.float_color.new('Tint')

def finish(name):
    bm.normal_update()
    me=bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    me.color_attributes.active_color=me.color_attributes.get('Tint')
    for m in materials:me.materials.append(m)
    me.validate();me.update()
    ob=bpy.data.objects.new(name,me)
    scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.uv.smart_project(angle_limit=1.12,island_margin=.002)
    bpy.ops.object.mode_set(mode='OBJECT')
    ob.select_set(False)
    me.calc_loop_triangles()
    print('Procession',name,len(me.loop_triangles),'tris',tuple(round(v,3) for v in ob.dimensions))
    return ob

def point(p,c,k=1):
    v=bm.verts.new(p)
    v[colors]=(*(min(1,x*k) for x in c),1)
    return v
def face(v,i=0):
    f=bm.faces.new(v)
    f.material_index=i

# Continuous sweeps share rings at bends. For vertical segments the auxiliary
# vector is transverse so embossed bands line up with the metal below.
def tube(path,width,c=brass,n=5,index=0):
    p=list(map(V,path))
    up=V((0,1,0))
    for j,v in enumerate(p):
        d=(p[min(len(p)-1,j+1)]-p[max(j-1,0)]).normalized()
        u=d.cross(up).normalized()
        up=u.cross(d).normalized()
        r=width[j] if isinstance(width,list) else width
        ring=[point(v+(cos(tau*k/n)*u+sin(tau*k/n)*up)*r,c,1-.09*(k%2)) for k in range(n)]
        if j:
            for k in range(n):face([prev[k-1],prev[k],ring[k],ring[k-1]],index)
        else:face(ring,index)
        prev=ring
    face(ring[::-1],index)
def lathe(x,y,z,profile,c=brass,n=8,index=0):
    tube([(x,y,z+h) for h,_ in profile],[r for _,r in profile],c,n,index)
def lamp(x,y,z,k):
    def body(profile,c,i=0):
        lathe(x,y,z,[(h*k,r*k) for h,r in profile],c,8,i)
    body([(-.48,.013),(-.29,.117),(-.25,.192),(-.19,.128)],brass)
    body([(-.23,.119),(-.13,.184),(.095,.21),(.24,.153)],glass,1)
    body([(.185,.16),(.205,.26),(.247,.24),(.35,.08),(.42,.072)],brass)
    for s in (-1,1):
        tube([(x+s*r*k,y,z+h*k) for r,h in [(.123,-.23),(.213,.03),(.221,.23)]],.02*k,iron)
    tube([(x,y-.134*k,z-.21*k),(x,y-.212*k,z+.01*k),(x,y-.194*k,z+.2*k)],.012*k,light)
def ivy(x,y,z,h):
    stages=int(h*5)+1
    path=[(x+.093*sin(i*.98+x),y-.056*sin(i*1.45),z-h*i/stages) for i in range(stages+1)]
    tube(path,.018,(.08,.127,.024),4,2)
    for i,p in enumerate(path):
        s=(-1)**i
        a=V(p)
        b=a+V((s*.18,random.uniform(-.18,.08),-.13))
        d=V((s*.17,random.uniform(-.12,.14),.14))*(.76-.41*i/stages)
        color=random.choice([leaf,(.144,.27,.043),(.039,.169,.092),(.103,.202,.058)])
        vs=[point(v,color,k) for v,k in [(a,.56),(b-d,1.1),(b+V((0,-.07,.02)),1.25),(b+d,.83),(2*b-a+V((0,0,-.11)),.51)]]
        for f in [(0,1,2),(0,2,3),(3,2,4),(1,4,2)]:face([vs[j] for j in f],2)

begin()
tube([(.35,0,-.58),(.85,0,0),(2.16,0,.32),(2.49,0,.04)],.038,iron)
tube([(.56,0,.02),(.71,0,.02),(.75,0,.02),(.85,0,.02),(2.16,0,.02),(2.25,0,.02),(2.27,0,.02),(2.55,0,.02),(2.89,0,.02)],
    [.119,.119,.18,.065,.065,.15,.071,.125,.006],light,8)
for x in [.91,1.46,2.01]:
    tube([(x,0,.08),(x,0,-.27)],.047,brass)
tube([(2.47,0,.068),(2.47,0,-.66)],.021,brass)
lamp(2.47,0,-.99,.92)
for i in range(8):
    ivy(.62+.29*cos(i*2.23),-.31-.24*sin(.41*i),.016,random.uniform(.46,2.44))
# Loose ends vary in length so the damaged fly has a ragged silhouette.
rows=22
cols=26
for j in range(rows+1):
    t=j/rows
    line=[]
    for i in range(cols+1):
        u=2*i/cols-1
        torn=(.27 if i in [1,9,22] else 0)+.059*sin(i*5)
        drop=2.47-.57*abs(u)+.076*cos(7*u)-torn
        x=1.46+.69*u+.074*sin(t*6)*t
        y=-.042-.108*sin(u*6+.46+t*1.7)-t*(.16+.077*cos(u*10+3*t))
        z=-.147-t*2.43+(2.43-drop)*t**3
        c=light if i in (1,cols-1) or j in (1,rows-1) else thread
        line.append(point((x,y,z),c,1-.26*cos(u*7)))
        if i and j:face([above[i-1],above[i],line[i],line[i-1]],3)
    above=line
standard=finish('Pilgrim')
begin()
# Draped gilt chains meet on the axis of the road. The lit astrolabe
# hangs high enough that a mounted player passes with clear headroom.
for s in [-1,1]:
    for sag,r in [(1.45,.034),(.79,.019)]:
        tube([(s*(.06+5.28*i/23),0,-sag*sin(i*pi/23)+.7*i/23) for i in range(24)],r)
    for j in range(1,8):
        u=j/8
        x=s*(.06+5.28*u)
        z=-1.45*sin(u*pi)+.7*u
        tube([(x,0,z+.66*sin(u*pi)),(x,0,z-.18)],.013,light,4)
        lamp(x,0,z-.36,.51 if j%2 else .29)
    for j in range(6):
        u=.7+.047*j
        ivy(s*(.06+5.28*u),-.14,-1.45*sin(u*pi)+.7*u,random.uniform(.25,1.14))
for rad,tilt,c in [(1.03,0,brass),(.909,0,light),(.85,.84,brass),(.687,.43,iron)]:
    tube([(rad*sin(i*tau/48)*cos(tilt),rad*sin(i*tau/48)*sin(tilt),rad*cos(i*tau/48)-.98) for i in range(49)],.045 if rad>1 else .028,c)
for i in range(12):
    a=tau*i/12
    tube([(r*sin(a),0,r*cos(a)-.98) for r in [.91,1.05,1.32 if i%3==0 else 1.13]],[.035,.076,.008],light)
tube([(0,0,.04),(0,0,-.49)],.044)
lamp(0,0,-.98,1.39)
pendant=finish('Orrery')
bpy.ops.export_scene.gltf(filepath=str(root/'art/world/procession.glb'),export_format='GLB',export_meshopt_compression_enable=True,export_vertex_color='NAME',export_vertex_color_name='Tint',export_all_vertex_colors=False,export_animations=False)
for m in materials:
    nt=m.node_tree
    n=nt.nodes.new('ShaderNodeVertexColor');n.layer_name='Tint'
    nt.links.new(n.outputs['Color'],nt.nodes['Principled BSDF'].inputs['Base Color'])
standard.location=(-6,0,3)
pendant.location=(0,4,5.1)
right=standard.copy();right.rotation_euler.z=pi;right.location.x=6;scene.collection.objects.link(right)
scene.world=bpy.data.worlds.new('Mist');scene.world.color=(.18,.237,.31)
bpy.ops.object.light_add(type='AREA',location=(-3,-6,6))
l=bpy.context.object;l.data.energy=1550;l.data.color=(1,.69,.4);l.data.size=7
l.rotation_euler=(V((0,0,2))-l.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-15,2.1))
scene.camera=bpy.context.object
scene.camera.rotation_euler=(V((0,0,2.7))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.camera.data.lens=42
scene.render.engine='CYCLES';scene.cycles.samples=4;scene.cycles.use_denoising=True
scene.render.resolution_x=1130;scene.render.resolution_y=552;scene.render.resolution_percentage=100
scene.render.filepath=str(root/'previews/procession-kit.png')
bpy.ops.render.render(write_still=True)
