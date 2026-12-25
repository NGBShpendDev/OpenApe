"""Rebuild the HUD's transparent item portraits and metal castings.
Blender --background --factory-startup --python blender/mire_hud.py
"""
import bpy, math, random
from mathutils import Vector
from pathlib import Path
from math import sin,cos,pi,tau
out=Path(__file__).resolve().parents[1]/'art'/'hud'
out.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=10
scene.cycles.use_denoising=True
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.world=bpy.data.worlds.new('Smoky daylight')
scene.world.color=(.26,.28,.34)
scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.26,.28,.34,1)
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
bpy.ops.object.camera_add(location=(0,0,9))
cam=bpy.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=4
scene.camera=cam
def light(loc,energy,size,color):
    bpy.ops.object.light_add(type='AREA',location=loc)
    o=bpy.context.object
    o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
    o.data.energy=energy
    o.data.size=size
    o.data.color=color
light((-3,4,5),630,4,(1,.86,.72))
light((2,-4,3),290,2,(.6,.8,1))
light((3,3,1),470,1.6,(1,.75,.45))
def mat(name,rgb,metal=0,rough=.37):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*rgb,1)
    m.metallic=metal
    m.roughness=rough
    m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF').inputs
    shader['Base Color'].default_value=(*rgb,1)
    shader['Metallic'].default_value=metal
    shader['Roughness'].default_value=rough
    return m
gold=mat('Honey bronze',(.84,.43,.115),.88,.26)
lightGold=mat('Gilded edges',(1,.71,.32),.77,.26)
iron=mat('Blackened iron',(.052,.058,.066),.84,.36)
brass=mat('Patina',(.28,.13,.042),.86,.31)
aqua=mat('Moonstone',(.04,.59,.69),.38,.2)
def finish(m,bev=0):
    o=bpy.context.object
    o.data.materials.append(m)
    if bev:
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        b=o.modifiers.new('Cut edge','BEVEL');b.width=bev;b.segments=2
    return o
def ellipse(x,y,z,w,h,d,m,angle=0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,location=(x,y,z))
    o=finish(m);o.scale=(w,h,d);o.rotation_euler.z=angle
    for p in o.data.polygons:p.use_smooth=True
    return o
def tube(x,y,z,r,g,m):
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=g,major_segments=96,minor_segments=12,location=(x,y,z))
    return finish(m)
def gem(x,y,z,w,h,angle,m):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,location=(x,y,z))
    o=finish(m);o.scale=(w,h,.1);o.rotation_euler.z=angle
def leaf(points,z,m,depth=.12,bev=.02):
    # Raised midrib reflects a separate highlight on either side.
    v=[(x,y,z) for x,y in points]+[(sum(x for x,y in points)/len(points),sum(y for x,y in points)/len(points),z+depth)]
    n=len(points);mesh=bpy.data.meshes.new('Chased leaf')
    mesh.from_pydata(v,[],[(i,(i+1)%n,n) for i in range(n)])
    obj=bpy.data.objects.new('Leaf',mesh);scene.collection.objects.link(obj)
    mesh.materials.append(m)
    b=obj.modifiers.new('Edge','BEVEL');b.width=bev;b.segments=2
def stroke(points,z,r,m):
    curve=bpy.data.curves.new('Inlay','CURVE');curve.dimensions='3D';curve.bevel_depth=r;curve.bevel_resolution=3
    s=curve.splines.new('BEZIER');s.bezier_points.add(len(points)-1)
    for p,xy in zip(s.bezier_points,points):
        p.co=(*xy,z);p.handle_left_type=p.handle_right_type='AUTO'
    curve.materials.append(m);scene.collection.objects.link(bpy.data.objects.new('Inlay',curve))
def render(name,n=192):
    scene.render.resolution_percentage=100
    scene.render.resolution_x=scene.render.resolution_y=n
    scene.render.filepath=str(out/(name+'.png'))
    bpy.ops.render.render(write_still=True)
    for o in list(scene.objects):
        if o.type in ['MESH','CURVE']:bpy.data.objects.remove(o,do_unlink=True)
# The inner radius leaves 69% of the image for a live liquid fill.
for r,t,z,m in [(1.51,.156,0,iron),(1.624,.045,.08,brass),(1.605,.028,.14,lightGold),(1.43,.054,.13,gold),(1.367,.026,.13,iron)]:
    tube(0,0,z,r,t,m)
for i in range(36):
    a=i*tau/36
    gem(1.518*cos(a),1.518*sin(a),.15,.061,.026,a,gold if i%3==0 else brass)
for sign in [1,-1]:
    for s in [1,-1]:
        for i in range(3):
            a=.02+i*.24
            def pt(t,r):return (s*r*sin(t+a),sign*r*cos(t+a))
            leaf([pt(0,1.53),pt(.23,1.8),pt(.59,1.84),pt(.31,1.61)],.21,gold,.1)
            leaf([pt(.02,1.49),pt(.23,1.47),pt(.43,1.54),pt(.24,1.57)],.24,lightGold,.055)
    leaf([(0,sign*1.99),(.29,sign*1.66),(0,sign*1.25),(-.29,sign*1.66)],.29,gold,.19)
    gem(0,sign*1.61,.475,.119,.208,0,aqua)
render('bezel',320)
# Filigree for the corners of journal pages.
for s in (0,1):
    def xy(points):return [(x,-y) if s==0 else (y,-x) for x,y in points]
    stroke(xy([(-1.84,-1.75),(-1.33,-1.48),(-.77,-1.7),(.3,-1.77),(1.94,-1.78)]),.03,.045,gold)
    stroke(xy([(-1.8,-1.9),(-.85,-1.87),(.05,-1.86)]),.01,.025,lightGold)
    leaf(xy([(-1.73,-1.65),(-.73,-1.3),(.85,-1.59),(-.71,-1.52)]),.08,gold)
    leaf(xy([(-1.63,-1.6),(-.93,-1.06),(-.1,-1.26),(-.68,-1.23)]),.12,brass)
    stroke(xy([(-1.49,-1.5),(-.67,-.96),(-.18,-1.24),(-.53,-1.3)]),.17,.032,lightGold)
    gem(1.08 if not s else -1.77,1.77 if not s else -1.08,.16,.17,.082,pi/2*s,lightGold)
leaf([(-1.9,1.89),(-1.03,1.63),(-.7,.72),(-1.61,1.02)],.18,gold,.27)
gem(-1.33,1.34,.46,.259,.336,.78,aqua)
# Four isolated corners for a resizable nine-slice frame.
for o in list(scene.objects):
    if o.type not in ['MESH','CURVE']:continue
    o.location.x-=2.1
    o.location.y+=2.1
    for x,y in [(-1,1),(-1,-1),(1,-1)]:
        twin=o.copy()
        scene.collection.objects.link(twin)
        twin.location.x*=x
        twin.location.y*=y
        twin.rotation_euler.z*=x*y
        twin.scale.x*=x
        twin.scale.y*=y
cam.data.ortho_scale=8.2
render('filigree',394)
cam.data.ortho_scale=4
bark=mat('Bark',(.24,.072,.022));wood=mat('Heartwood',(.82,.447,.132))
rope=mat('Cord',(.73,.44,.19));green=mat('Leaf',(.108,.47,.125))
cream=mat('Ivory',(.9,.78,.53));blue=mat('Azure',(.019,.22,.72),.19)
def cyl(pos,r,h,m,axis=(0,0,1)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=16,radius=r,depth=h,location=pos)
    o=finish(m,.026);o.rotation_euler=Vector(axis).to_track_quat('Z','Y').to_euler();return o
axis=Vector((-.71,-.45,.54)).normalized()
for p in [Vector((.34,-.52,0)),Vector((-.37,.4,0)),Vector((.02,.15,.87))]:
    cyl(p,.55,2.53,bark,axis)
    cyl(p+axis*1.27,.45,.034,wood,axis)
    for j in range(3):
        cyl(p+axis*(1.3+j*.023),.34-j*.1,.025,[bark,wood,bark][j],axis)
    for j in (-.71,.55):cyl(p+axis*j,.578,.11,rope,axis)
render('logs')
for x,y,k in [(-.82,.08,.78),(.42,.75,1),(.94,-.59,.63)]:
    ellipse(x,y-k*.66,0,.22*k,.94*k,.2*k,cream,-x*.36)
    ellipse(x,y,.31,1*k,.67*k,.7*k,blue,-x*.36)
    for u,v in [(-.45,.09),(.04,.32),(.41,-.16)]:
        ellipse(x+u*k,y+v*k,.92*k+.18,.116*k,.089*k,.074,aqua)
for i in range(7):
    x=(i-3)*.53
    leaf([(0,-1.69),(x-.28,-1.33),(x,-.66+.14*cos(i)),(x+.28,-1.37)],.62,green)
render('herbs')
silver=mat('Scales',(.21,.62,.65),.44)
leaf([(-.56,-.16),(-1.74,-.23),(-1.45,-.81),(-1.24,-1.57),(-.44,-.69)],0,blue)
leaf([(-.42,.36),(.33,1.47),(.75,.56)],.02,blue)
ellipse(.19,.11,.1,1.52,.73,.54,silver,.54)
ellipse(.45,-.13,.24,1.1,.43,.34,cream,.54)
ellipse(1,.63,.22,.61,.63,.47,aqua,.54)
ellipse(1.15,.82,.69,.18,.18,.09,lightGold)
ellipse(1.16,.84,.77,.108,.115,.06,iron)
for i in range(3):stroke([(-.71+.29*i,.08+.16*i),(-.41+.29*i,-.17+.16*i),(-.35+.29*i,-.36+.16*i)],.626,.05,blue)
render('fish')
red=mat('Chilli',(.76,.066,.018))
ellipse(0,-.36,0,1.51,1.12,.83,brass)
ellipse(0,.07,.52,1.57,.84,.51,lightGold)
ellipse(0,.1,.63,1.43,.7,.52,red)
rng=random.Random(6)
for i in range(24):
    a=rng.random()*tau;r=.52+(.54*rng.random())
    gem(cos(a)*r,.21+sin(a)*r*.49,1.2,.245,.206,a,rng.choice([green,cream,wood,red]))
for x in [-.52,.25,.99]:
    stroke([(x,.64),(x-.24,1.12),(x,1.62)],.43,.062,cream)
render('meals')
leaf([(0,1.8),(-1.41,1.2),(-1.14,-.59),(0,-1.8),(1.14,-.59),(1.41,1.2)],0,gold,.27)
leaf([(0,1.44),(-1.14,1.04),(-.88,-.51),(0,-1.42),(.88,-.51),(1.14,1.04)],.28,iron,.16)
for s in [1,-1]:
    leaf([(0,-.97),(s*.89,.74),(s*.37,.48),(0,.28)],.46,lightGold)
gem(0,.35,.62,.42,.77,0,aqua)
render('ward')
