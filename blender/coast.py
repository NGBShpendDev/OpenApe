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
shaft((0,0,-.48),(.16,.04,4.95),.36,.09,ink,copper)
for i in range(8):
    x,y=cos(2.4*i),sin(2.4*i);r=1.52-.135*i;h=2+.48*i
    shaft((0,0,h-.89),(x*r,y*r,h),.15,.046,ink,copper,6)
    orb(x*r,y*r,h,r*1.13,r*1.04,.83,(.44,.64,.47),7)
orb(.13,0,5.84,.86,.86,1.2,(.76,.77,.46),7)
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
