"""Rebuild four hanging votives at origin. Local -Y faces aisle, Z is up.
Blender --background --factory-startup --python blender/vault_icons.py"""
from pathlib import Path
from math import pi, sin, cos, tau
import random, bpy, bmesh
from mathutils import Vector, Matrix
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
rng=random.Random(108)
def material(name, rgb, metallic, roughness, light=False):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes['Principled BSDF'].inputs
    p['Base Color'].default_value=(*rgb,1)
    p['Metallic'].default_value=metallic
    p['Roughness'].default_value=roughness
    if light:
        p['Emission Color'].default_value=(*rgb,1)
        p['Emission Strength'].default_value=2.4
    return m
brass=material('Champagne',(.74,.42,.13),.78,.31)
patina=material('OldBell',(.26,.109,.038),.67,.43)
wood=material('Ironwood',(.102,.055,.032),0,.84)
glass=material('Glacier',(.095,.32,.47),.47,.18)
indigo=material('Lapis',(.087,.034,.21),.49,.29)
def start(name,solid,col):
    global bm, materials, title
    title=name
    bm=bmesh.new()
    materials=[solid,brass,material('Wick'+name,col,0,.36,True)]
def finish():
    mesh=bpy.data.meshes.new(title)
    bm.normal_update();bm.to_mesh(mesh);bm.free()
    for m in materials:mesh.materials.append(m)
    mesh.validate();mesh.update()
    obj=bpy.data.objects.new(title,mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.uv.smart_project(angle_limit=1.1,island_margin=.002)
    bpy.ops.object.mode_set(mode='OBJECT')
    obj.select_set(False)
    print(title,tuple(round(v,2) for v in obj.dimensions),sum(len(p.vertices)-2 for p in mesh.polygons),'triangles')
    return obj
def lathe(profile,n=16,m=0,at=(0,0,0),matrix=Matrix.Identity(3)):
    rings=[]
    loop=profile[0]==profile[-1]
    for z,r in (profile[:-1] if loop else profile):
        rings.append([bm.verts.new(Vector(at)+matrix@Vector((r*cos(tau*j/n),r*sin(tau*j/n),z))) for j in range(n)])
    if loop:rings.append(rings[0])
    for a,b in zip(rings,rings[1:]):
        for j in range(n):
            f=bm.faces.new([a[j-1],a[j],b[j],b[j-1]])
            f.material_index=m
            f.smooth=n>=12
    if loop:return
    for q in (rings[0][::-1],rings[-1]):
        bm.faces.new(q).material_index=m
def branch(a,b,r,t=None,m=0,n=7):
    d=Vector(b)-Vector(a)
    lathe([(0,r),(d.length,t if t!=None else r)],n,m,a,d.to_track_quat('Z','X').to_matrix())
def bead(x,y,z,s,m=2,n=10):
    lathe([(-.99*s,.09*s),(-.69*s,.71*s),(0,s),(.69*s,.71*s),(.99*s,.09*s)],n,m,(x,y,z))
def hoop(r,w,angle=0,tilt=0,m=1,pos=(0,0,0),n=40):
    a=Matrix.Rotation(tilt,3,'Y') @ Matrix.Rotation(angle,3,'Z')
    lathe([(-w,r-w),(-w,r+w),(w,r+w),(w,r-w),(-w,r-w)],n,m,pos,a@Matrix.Rotation(pi/2,3,'X'))
def hanger(z):
    for j in range(8):
        hoop(.145,.033,pi/2*(j%2),0,1,(0,0,z+j*.228),12)
start('Tocsin',patina,(1,.29,.035))
lathe([(-.7,.035),(-.7,.29),(-1.23,1.12),(-1.34,1.48),(-1.23,1.54),(-1.11,1.52),(-1,1.33),(-.65,1.07),(-.35,1),(.72,.88),(.92,.78),(1.07,.44),(1.16,.26),(1.25,.18)],24)
for z,r,m in [(-1.13,1.54,1),(-.89,1.28,2),(-.5,1.06,1),(.53,.939,1),(.69,.919,2),(.82,.876,1)]:
    lathe([(z-.04,r*.95),(z-.025,r),(z+.025,r),(z+.04,r*.95)],24,m)
for j in range(16):
    a=tau*j/16
    lathe([(-.36,.008),(0,.128),(.33,.008)],4,2 if j%4==0 else 1,(.96*cos(a),.96*sin(a),0))
branch((0,0,-.65),(0,0,-1.54),.07,.11,1)
bead(0,0,-1.47,.29,2,12)
hanger(1.29)
bell=finish()
start('Canticle',glass,(.09,.68,1.0))
for j in range(-5,6):
    x=.34*j;y=.04*abs(j);h=1.76-.28*abs(j)
    lathe([(-h*.61-.58,.01),(-h*.61,.153),(.61*h,.153),(h+.19,.143),(h+.34,.09)],8,0,(x,y,0))
    for z,m in [(-h*.61,1),(-h*.61+.13,2),(h+.18,1)]:
        lathe([(z-.033,.17),(z+.033,.17)],8,m,(x,y,0))
    branch((x,y-.154,-h*.61+.22),(x,y-.154,h+.12),.018,.012,2,5)
    if not j%2:
        bead(x,y,-h*.61-.72,.075)
    if j:branch((0,.19,1.82),(x,y,h+.24),.036,.036,1)
hoop(1.51,.055,0,0,1,(0,.26,0))
hanger(2.04)
pipes=finish()
start('Canopy',wood,(.052,1,.52))
for side in [-1,1]:
    for n in range(3):
        r=.19
        a=(0,0,2.31)
        for j in range(1,10):
            x=side*(sin(j*.59+n*.32)*.69+n*.54-.28)
            b=(x,.18*sin(n+j*.71),2.27-j*.435)
            branch(a,b,r,r*.78)
            if j in (3,4,6,7):
                s=rng.uniform(.24,.52)
                p=(x+side*s*.78,b[1]-.28,b[2]+.16)
                branch(b,p,.054,.041)
                lathe([(-.056*s,.25*s),(.024*s,s),(.46*s,.75*s),(.67*s,.1*s)],9,2,p)
                lathe([(.094*s,s),(.53*s,.75*s),(.71*s,.1*s)],9,0,p)
                branch(b,(x+.09,b[1],b[2]-.82),.025,.012)
                bead(x+.09,b[1],b[2]-.85,.054)
            a=b;r*=.78
hoop(1.31,.042,0,0,1,(0,.24,.36))
tree=finish()
start('Orrery',indigo,(.59,.27,1))
for j in range(3):
    r=1.74-j*.26
    a=[0,.85,-.97][j]
    t=[0,.58,.98][j]
    hoop(r,.045,a,t,1)
    A=Matrix.Rotation(t,3,'Y') @ Matrix.Rotation(a,3,'Z')
    for k in range(12):
        p=A@Vector((r*sin(k*tau/12),0,r*cos(k*tau/12)))
        bead(*p,.154 if k%4==0 else .062,0 if k%4==0 else 2,8)
bead(0,0,0,.63,0,20)
hoop(.75,.035,.44,.06,2)
for j in range(12):
    a=tau*j/12
    branch((1.72*sin(a),0,1.72*cos(a)),(2.08*sin(a),0,2.08*cos(a)),.1,.004,1)
hanger(1.84)
sky=finish()
out=root/'art/ruins/Votives.glb'
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,export_animations=False)
print(out.stat().st_size,'bytes')
for obj,x in zip([bell,pipes,tree,sky],[-6.75,-2.25,2.25,6.75]):
    obj.location.x=x
def point(o):
    o.rotation_euler=(Vector((0,0,.34))-o.location).to_track_quat('-Z','Y').to_euler()
for pos,col,power in [((-4,-6,6),(1,.78,.53),1820),((6,-4,2),(.54,.74,1),1100),((0,4,3),(1,.65,.34),1800)]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    l=bpy.context.object;l.data.energy=power;l.data.color=col;l.data.size=5;point(l)
bpy.ops.object.camera_add(location=(2,-19,-3))
scene.camera=bpy.context.object;point(scene.camera);scene.camera.data.lens=35
scene.render.engine='CYCLES';scene.cycles.samples=5;scene.cycles.use_denoising=True
scene.render.resolution_x=1280;scene.render.resolution_y=426;scene.render.resolution_percentage=100
scene.render.filepath=str(root/'previews/vault-votives.png')
bpy.ops.render.render(write_still=True)
