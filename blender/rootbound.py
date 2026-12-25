"""The Rootbound. Authored at the colossus 5.2 metre bind height.
+Y in game is Blender Z, forward +Z in game is Blender -Y.
To preview the bind pose, set ROOTBOUND_REFERENCE to a temp JSON path
and run node --test test/rootbound-kit.test.js before running Blender.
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
for name,metal,rough in [('BogIvory',.11,.69),('CoalHeart',.14,.29)]:
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    bsdf=m.node_tree.nodes['Principled BSDF'].inputs
    bsdf['Base Color'].default_value=(1,1,1,1)
    bsdf['Metallic'].default_value=metal
    bsdf['Roughness'].default_value=rough
    if name=='CoalHeart':
        bsdf['Emission Color'].default_value=(1,.145,.018,1)
        bsdf['Emission Strength'].default_value=2
    materials.append(m)
brass=(.37,.169,.062)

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
    print('Rootbound',name,len(me.loop_triangles),'tris',tuple(round(v,3) for v in ob.dimensions))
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
ivory=(.59,.433,.267)
umber=(.14,.061,.022)
bark=(.087,.047,.038)
pitch=(.021,.009,.012)
hot=(1,.36,.04)
lichen=(.094,.153,.044)
def branch(points,radii,c=ivory,i=0,n=7):
    tube([(x,-z,y) for x,y,z in points],radii,c,n,i)
def bud(center,size,c,i=0):
    x,y,z=center
    w,h,d=size
    points=bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1)['verts']
    for v in points:
        a,b,k=v.co
        v.co=(x+w*a,-z+b*d,y+h*k)
        v[colors]=(*(u*(.77+.23*k) for u in c),1)
        for f in v.link_faces:f.material_index=i
def twine(points,r,c=ivory,steps=11):
    axes=list(map(V,points))
    curve=[]
    width=[]
    for i in range(steps+1):
        u=i/steps
        curve.append(tuple(axes[0]*(1-u)**2+axes[1]*2*u*(1-u)+axes[2]*u**2))
        width.append(max(.005,r*(1-u**1.3)))
    branch(curve,width,c)
begin()
bud((0,4.47,.49),(.53,.536,.34),pitch)
branch([(0,4.01,.68),(0,4.26,.83),(0,4.54,.8),(0,4.85,.64),(0,5.29,.27)],[.019,.113,.081,.17,.009])
for s in [-1,1]:
    def path(rows):return [(s*x,y,z) for x,y,z in rows]
    branch(path([(.015,4.45,.79),(.18,4.57,.78),(.42,4.7,.61),(.58,4.83,.34),(.37,5.05,.04)]),[.058,.108,.151,.109,.012])
    branch(path([(.067,4.365,.822),(.222,4.432,.811),(.402,4.557,.687)]),[.009,.061,.011],hot,1)
    branch(path([(.243,4.291,.755),(.34,4.341,.737),(.48,4.46,.624)]),[.011,.038,.005],hot,1)
    branch(path([(.11,4.179,.739),(.31,4.21,.72),(.52,4.35,.55),(.646,4.66,.17)]),[.023,.107,.15,.016],brass)
    for j in range(5):
        x=.143+j*.066
        twine(path([(x,4.20+j*.021,.709),(x+.02,4.03,.84),(x-.055,3.97-.089*sin(j*.6),.76)]),.043+j*.005)
    # Branching blackwood antlers with pale worn tips and a few snapped tines.
    a=random.uniform(-.18,.18)
    branch(path([(.28,4.67,.29),(.56,4.91,.11),(.94,5.06,-.23),(1.13,5.5,-.42),(1.41,5.8+a,-.33),(1.52,6.27+a,-.38)]),[.212,.195,.155,.118,.056,.009],umber,0,10)
    twine(path([(.72,4.98,-.09),(.74,5.49,.21),(.41,5.88+a,.31)]),.119,brass)
    twine(path([(1.04,5.26,-.31),(1.66,5.32,-.21),(1.96,5.87+a,.02)]),.106,ivory)
    twine(path([(1.47,5.39,-.18),(1.76,5.37,-.1),(2.04,5.43,-.39)]),.07,umber)
    twine(path([(1.30,5.68,-.33),(.91,5.98,-.26),(1.05,6.39-a,.07)]),.069,ivory)
    twine(path([(.39,4.74,.46),(.91,4.9,.49),(1.08,5.36,.29)]),.082,ivory)
    for k in range(6):
        x=.32+.081*k
        bud((s*x,4.85+.039*k,.231-k*.045),(.097,.095,.124),lichen)
head=finish('ThornMask')
begin()
bud((0,3.21,.817),(.537,.684,.24),pitch)
bud((0,3.24,1.025),(.236,.381,.197),hot,1)
branch([(0,2.963,1.175),(0,3.22,1.23),(0,3.572,1.156)],[.014,.068,.01],pitch)
for s in [-1,1]:
    for j in range(4):
        y=2.65+.24*j
        branch([(s*.08,y,.97),(s*(.33+.028*j),y+.157,1.022),(s*.598,y+.23,.754),(s*(.7+.082*j),y+.57,.41),(s*.662,y+.641,.22)],
               [.018,.076,.135,.09,.012],ivory if j%2==1 else brass)
    twine([(s*.137,3.766,.834),(s*.54,3.67,1.38),(s*.079,2.79,1.087)],.079,bark)
    for j in range(3):
        branch([(s*.26,3.04+.242*j,1.043),(s*.493,3.18+.24*j,.929),(s*.91,3.48+.24*j,.461)],[.01,.038,.003],hot,1)
    for j in range(3):
        x=.49+j*.251
        twine([(s*x,3.96,-.41),(s*(x+.26),4.37,-.95),(s*(x+.49),4.87+random.random()*.43,-1.16)],.173,umber)
torso=finish('BriarCage')
for s in [-1,1]:
    begin()
    x=1.13*s;y=3.96-.058*s
    bud((x,y,-.09),(.603,.474,.583),bark)
    for i in range(8):
        u=i/7
        a=u*pi-.95
        t=(x+.27*s,y+.33*cos(a),.43*sin(a))
        twine([t,(x+s*.74,y+.49*cos(a),.59*sin(a)),(s*random.uniform(1.86,2.45),y+.84*cos(a)+.27,.791*sin(a))],.178,random.choice([ivory,umber,brass]))
        bud((x+.31*s,y+.427*cos(a),.439*sin(a)),(.152,.114,.155),lichen)
    for j in range(3):
        bud((x+.27*s,y+.23-.138*j,.461),(.181,.064,.121),brass)
        bud((x+.27*s,y+.195-.138*j,.477),(.156,.041,.116),hot,1)
    finish('ThicketL' if s>0 else 'ThicketR')
bpy.ops.export_scene.gltf(filepath=str(root/'art/monsters/rootbound.glb'),export_format='GLB',export_meshopt_compression_enable=True,export_vertex_color='NAME',export_vertex_color_name='Tint',export_all_vertex_colors=False,export_animations=False)
for m in materials:
    nt=m.node_tree
    n=nt.nodes.new('ShaderNodeVertexColor');n.layer_name='Tint'
    nt.links.new(n.outputs['Color'],nt.nodes['Principled BSDF'].inputs['Base Color'])
import json,os
ref=Path(os.environ.get('ROOTBOUND_REFERENCE',''))
if ref.is_file():
    vs,indices=json.loads(ref.read_text())
    me=bpy.data.meshes.new('Rest skin')
    me.from_pydata([(x,-z,y) for x,y,z in vs],[],[indices[i:i+3] for i in range(0,len(indices),3)])
    mat=bpy.data.materials.new('Charred wood')
    mat.diffuse_color=(.059,.031,.023,1)
    me.materials.append(mat)
    scene.collection.objects.link(bpy.data.objects.new('Reference',me))
scene.world=bpy.data.worlds.new('Mist');scene.world.color=(.16,.19,.22)
for pos,color in [((-3,-5,7),(1,.63,.36)),((2,2,5),(.42,.63,1))]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    l=bpy.context.object;l.data.energy=550;l.data.color=color;l.data.size=4
    l.rotation_euler=(V((0,0,3))-l.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(2,-11,3.8))
scene.camera=bpy.context.object
scene.camera.rotation_euler=(V((0,0,3.63))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.camera.data.lens=61
scene.render.engine='CYCLES';scene.cycles.samples=4;scene.cycles.use_denoising=True
scene.render.resolution_x=782;scene.render.resolution_y=808;scene.render.resolution_percentage=100
scene.render.filepath=str(root/'previews/rootbound-kit.png')
bpy.ops.render.render(write_still=True)
