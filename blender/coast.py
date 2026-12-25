"""Rebuild the outer coast kit with blender -b --factory-startup -P blender/coast.py.
Local -Y faces the player. Mirrored wings, claws and legs pivot at their roots.
"""
from pathlib import Path
import bpy
from mathutils import Vector
from math import pi, cos, sin, tau
bpy.ops.wm.read_factory_settings(use_empty=True)
V,F,C=[],[],[]
ink=(.017,.034,.063)
slate=(.07,.16,.19)
copper=(.48,.19,.049)
gold=(.98,.57,.15)
ivory=(1,.87,.53)
gem=(.12,.92,.86)
red=(.86,.12,.028)
shell=(.23,.38,.49)
ice=(.52,.84,1)
def pts(rings,n):
    start=len(V)
    for j,ring in enumerate(rings):
        for i,(p,c) in enumerate(ring):
            V.append(p);C.append((*c,1))
            if j:
                a=start+j*n+i;b=start+j*n+(i+1)%n
                F.append((a-n,b-n,b,a))
    F.extend([tuple(range(start+n-1,start-1,-1)),tuple(range(len(V)-n,len(V)))])
def shaft(a,b,r,t,c,d=None,n=8):
    a,b=Vector(a),Vector(b)
    q=(b-a).to_track_quat('Z','Y')
    pts([[(p+q@Vector((w*cos(i*tau/n),w*sin(i*tau/n),0)),k) for i in range(n)] for p,w,k in [(a,r,c),(b,t,d or c)]],n)
def orb(x,y,z,w,d,h,c,n=10):
    pts([[((x+w*s*cos(i*tau/n),y+d*s*sin(i*tau/n),z+h*v),tuple(k*f for k in c)) for i in range(n)]
         for v,s,f in [(-.99,.13,.36),(-.61,.79,.63),(0,1,.85),(.65,.76,1),(.99,.12,1)]],n)
def plate(a,b,c,d,col,mid):
    k=len(V);V.extend([a,b,c,d,mid]);C.extend([(*col,1)]*4+[(*ice,1)])
    for j in range(4):F.append((k+j,k+(j+1)%4,k+4))
def finish(name):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(V,[],F);mesh.update()
    assert not mesh.validate(),name
    if name not in ('Beacon','Lens','Dial','Spar'):
        mesh.polygons.foreach_set('use_smooth',[True]*len(mesh.polygons))
    attr=mesh.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
    for v,c in zip(attr.data,C):v.color=c
    mesh.color_attributes.active_color=attr
    bpy.context.collection.objects.link(bpy.data.objects.new(name,mesh))
    V.clear();F.clear();C.clear()
def tower(profile,n=12):
    pts([[((w*cos(i*tau/n),w*sin(i*tau/n),z),k) for i in range(n)] for z,w,k in profile],n)
tower([(-.65,1.3,ink),(.17,1.34,slate),(.29,1.24,gold),(.45,1.09,copper),(.54,.99,ink),(1,.86,slate),(5,.62,shell),(5.08,.83,gold),(5.26,.88,copper),(5.39,1.12,ink),(5.6,1.12,gold),(5.78,.91,copper),(5.87,.01,ink)])
for i in range(6):
    x,y=cos(i*pi/3),sin(i*pi/3)
    shaft((x,y,.3),(.65*x,.65*y,4.95),.22,.076,slate,ink)
    shaft((.94*x,.94*y,5.6),(.77*x,.77*y,7.8),.087,.062,gold,copper)
    shaft((.83*x,.83*y,6.2),(1.31*x,1.31*y,7.07),.13,.018,copper,gold)
tower([(7.7,.02,ink),(7.8,1.23,copper),(7.96,1.34,gold),(8.1,.99,slate),(8.88,.28,ink),(9,.29,gold),(9.9,.008,ivory)])
finish('Beacon')
tower([(5.91,.01,gold),(6.6,.55,ivory),(6.77,.59,gem),(7.6,.01,ivory)],8)
finish('Lens')
tower([(-.3,1,ink),(.12,1.04,slate),(.21,.93,copper),(.37,.86,gold),(.48,.75,slate),(.58,.45,ink),(1.2,.32,shell),(1.33,.71,gold),(1.41,.77,copper),(1.48,.69,ink),(1.49,.001,gem)])
for i in range(8):
    x,y=cos(i*pi/4),sin(i*pi/4)
    shaft((.63*x,.63*y,1.46),(.7*x,.7*y,1.65+.24*(i%2)),.079,.007,gold,ivory)
finish('Dial')
for i in range(5):
    x,y=cos(2.4*i),sin(2.4*i)
    shaft((0,0,-.3),(.46*x,.46*y,.71+.24*i),.31,.11,ink,ice,5)
    shaft((.46*x,.46*y,.71+.24*i),(.53*x,.53*y,1.06+.24*i),.11,.001,ice,gem,5)
finish('Spar')
# Windswept cedars, swept eaves with ragged, split branch tips.
shaft((0,0,-.62),(.36,.04,5.66),.31,.059,ink,copper)
for i in range(7):
    a=i*2.4;x,y=cos(a),sin(a)
    r=1.95-.21*i;h=1.88+.63*i
    shaft((.03*i,0,h-.73),(.8*x*r,.8*y*r,h+.1),.12,.04,ink,copper,5)
    for j in range(9):
        angle=a+(j-4)*.39
        X,Y=cos(angle),sin(angle)
        v=1+.19*cos(j*33+i)
        def leaf(s,t,z):
            return (.06*i+r*(X*s-Y*t+.24*x),r*(Y*s+X*t+.24*y),h+z+.21*sin(j+i))
        k=len(V)
        V.extend([leaf(.04,0,.73),leaf(.64,-.24,.08),leaf(.7,0,.29),leaf(1.17*v,0,-.2),leaf(.64,.24,.08),leaf(.79,0,-.21)])
        C.extend([(*col,1) for col in [( .1,.22,.18),(.24,.51,.32),(.52,.73,.39),(.86,.82,.57),(.27,.5,.42),slate]])
        for f in [(0,1,2),(2,1,3),(2,3,4),(0,2,4),(0,5,1),(1,5,3),(3,5,4),(4,5,0)]:
            F.append(tuple(k+l for l in f))
finish('Grove')
for i in range(6):
    x,y=.48*cos(i*2.4),.48*sin(i*2.4);h=.4+.15*(i%3)
    shaft((x*.6,y*.6,-.1),(x,y,h),.093,.04,slate,ivory,6)
    orb(x,y,h,.3,.3,.18,gem if i%2 else gold,8)
finish('Caps')
for name in ['Ray','Moth','Stag','Crab']:
    fly=name in ['Ray','Moth'];z=1.42 if fly else (1.09 if name=='Stag' else .66)
    w,d,h={'Ray':(.68,1,.39),'Moth':(.39,.77,.44),'Stag':(.43,.89,.47),'Crab':(.89,.69,.49)}[name]
    orb(0,0,z,w,d,h,shell if name!='Crab' else copper,14)
    orb(0,-.09,z+h*.53,w*.9,d*.79,h*.66,slate)
    for i in range(4):
        y=(i-1.5)*.31
        shaft((0,y,z+.2),(0,y+.25,z+h+.32-.07*abs(i-1)),.16,.004,gold,ice,5)
    if name=='Stag':
        shaft((0,-.52,z),(0,-.95,1.94),.41,.22,slate,shell)
        z,d,w=1.94,1.15,.39
        orb(0,-1,z,.34,.41,.35,shell)
        orb(0,-1.34,1.83,.24,.31,.18,slate)
        orb(0,-1.58,1.83,.16,.11,.12,ink)
    if name=='Ray':shaft((0,.4,z),(0,2.34,z+.54),.22,.014,slate,gold)
    for s in [-1,1]:
        x=s*w*.48
        if name=='Stag':x=s*.244;d=1.45
        orb(x,-d*.81,z+.065,.157,.179,.159,ink)
        orb(x,-d*.81-.13,z+.074,.106,.085,.104,ivory)
        if name=='Stag':
            shaft((x,-.91,2.1),(.86*s,-.58,2.91),.094,.019,copper,ivory)
            for j in range(3):
                k=.19+.18*j
                shaft((s*k,-.91+.09*j,2.1+.213*j),(s*(k+.05),-1.15+.21*j,2.66+.19*j),.063,.005,gold,ivory)
        elif name=='Moth':
            shaft((x,-.37,z),(.62*s,-.79,z+.99),.065,.009,slate,gold)
            orb(.62*s,-.79,z+.99,.095,.095,.095,gem)
        else:
            shaft((x,-.5,z-.15),(x*1.55,-1.26,z+.13),.151,.016,gold,ivory)
    finish(name)
    if fly:
        for j in range(2 if name=='Moth' else 1):
            u=-1 if j==0 else 1
            edge=(1.52,.92,.26) if j else (1.93,-1.04,.64 if name=='Moth' else .1)
            if name=='Moth':
                edge=(1.54,1.07,.34) if j else (1.91,-.98,1.17)
                plate((0,0,0),edge,(1.5,u*.12,.63),(.15,.02,.07),gold if j else shell,(.99,u*.4,.65))
                plate((0,0,0),(1.5,u*.12,.63),(1.08,u*1.25,.36),edge,slate,(1.17,u*.53,.74))
            else:plate((0,-.6,0),edge,(1.41,.32,.27),(.15,1,-.15),slate,(.65,.07,.29))
            shaft((0,-.51,0),edge,.105,.01,gold,ivory)
            orb(1.09,u*.39,.68 if name=='Moth' else .23,.28,.19,.062,ink)
            orb(1.09,u*.39,.73 if name=='Moth' else .28,.16,.12,.05,gem)
    elif name=='Stag':
        shaft((0,0,0),(.07,0,-.52),.21,.091,shell,slate)
        shaft((.07,0,-.52),(.1,-.1,-.99),.102,.065,copper,ivory)
        orb(.1,-.18,-1,.124,.19,.098,ink)
    else:
        for j in range(4):
            y=.35*j-.49
            shaft((0,y,0),(.69,y*1.71,.25),.12,.088,slate,copper)
            shaft((.69,y*1.71,.25),(.91,y*2.3,-.66),.12,.008,copper,ivory)
        shaft((0,-.25,0),(.79,-1.02,.07),.17,.19,slate,red)
        orb(.77,-1.12,.21,.38,.4,.32,red)
        for j in [-1,1]:shaft((.77+j*.25,-1.17,.23),(.77+j*.06,-1.78,.33),.19,.018,red,ivory)
    finish(name+'Limb')
bpy.ops.export_scene.gltf(filepath=str(Path(__file__).resolve().parents[1]/'art/coast.glb'),
    export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression',
    export_materials='NONE',export_vertex_color='ACTIVE',export_format='GLB',export_texcoords=False)

# Optional menu portraits. Only the selected page loads its image.
# blender -b --factory-startup -P blender/coast.py -- --portraits
import sys
if '--portraits' in sys.argv:
    from mathutils import Color
    scene=bpy.context.scene
    scene.render.engine='CYCLES'
    scene.cycles.device='CPU'
    scene.cycles.samples=6
    scene.render.resolution_x=scene.render.resolution_y=384
    scene.render.resolution_percentage=100
    scene.render.film_transparent=True
    scene.render.image_settings.file_format='WEBP'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.image_settings.quality=88
    scene.world=bpy.data.worlds.new('Daylight')
    scene.world.color=(.44,.52,.68)
    for ob in scene.objects:ob.hide_render=True
    material=bpy.data.materials.new('Shell');material.use_nodes=True
    nodes=material.node_tree.nodes;links=material.node_tree.links
    vertex=nodes.new('ShaderNodeVertexColor');vertex.layer_name='Pigment'
    mix=nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY'
    mix.inputs[0].default_value=.86
    links.new(vertex.outputs[0],mix.inputs[1])
    links.new(mix.outputs[0],nodes.get('Principled BSDF').inputs[0])
    for m in bpy.data.meshes:m.materials.append(material)
    bpy.ops.object.camera_add(location=(0,-11,5.1));cam=scene.camera=bpy.context.object
    cam.data.type='ORTHO'
    for rot,energy,tint in [((.77,-.67,0),3.9,(1,.81,.64)),((-1.2,.26,0),5,(.47,.8,1))]:
        bpy.ops.object.light_add(type='SUN',rotation=rot)
        light=bpy.context.object.data;light.color=tint;light.energy=energy
    for i,(name,tint) in enumerate(zip(['Ray','Moth','Crab','Stag','Moth','Crab','Ray','Stag'],
                                       [0xbb9aff,0x8df4ff,0xe6eaff,0xff9554,0x73ff9b,0xff6931,0xe47aff,0xc3fa65])):
        col=Color(tuple((tint>>b&255)/255 for b in (16,8,0))).from_srgb_to_scene_linear()
        mix.inputs[2].default_value=(*col,1)
        o=scene.objects[name];o.hide_render=False;o.rotation_euler.z=-.52
        limbs=[]
        for side in (-1,1):
            for z in ([.54,-.54] if name=='Stag' else [0]):
                a=scene.objects[name+'Limb'].copy();limbs.append(a)
                scene.collection.objects.link(a);a.hide_render=False;a.parent=o
                a.location=(side*dict(Stag=.23,Crab=.45,Ray=.22,Moth=.22)[name],z,dict(Stag=1.09,Crab=.66,Ray=1.42,Moth=1.42)[name])
                a.scale.x=side
                if name=='Stag':a.rotation_euler.x=side*z*.45
                if name=='Moth':a.rotation_euler.y=-.43*side
        cam.rotation_euler=(Vector((0,0,dict(Stag=1.53,Ray=1.42,Moth=2.05,Crab=.7)[name]))-cam.location).to_track_quat('-Z','Y').to_euler()
        cam.data.ortho_scale=dict(Stag=3.64,Ray=4.59,Moth=4.2,Crab=3.98)[name]
        scene.render.filepath=str(Path(__file__).resolve().parents[1]/('art/chronicle/shore%d.webp'%i))
        bpy.ops.render.render(write_still=True)
        o.hide_render=True
        for a in limbs:a.hide_render=True
