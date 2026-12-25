"""blender -b --factory-startup -P blender/island_ports.py -- --icons
All origins are at ground contact. Local -Y is the shop front (+Z in game).
"""
import bpy,math,sys,random
from pathlib import Path
from math import pi,tau,sin,cos
from mathutils import Vector,Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
out=Path(__file__).resolve().parents[1]/'art'/'ports'
out.mkdir(exist_ok=True)
rng=random.Random(4247)
V=[];F=[];C=[]
def dye(h):
    return tuple(((h>>i&255)/255)**2.2 for i in (16,8,0))
def tone(c,k):
    return tuple(min(1,f*k) for f in c)
ink,slate,stone,milk,wood,oak,honey,metal,gold,shine,glass,moss,red,tiles,aqua=map(dye,(
 0x102033,0x415264,0x97a2a1,0xeed9ae,0x522c28,0x925039,0xd98b45,0x905335,0xf3b04a,0xffefa0,0xffba52,0x577958,0xcf4337,0x326278,0x40dddb))
def rings(loops,cap=True):
    n=len(loops[0]);start=len(V)
    for j,loop in enumerate(loops):
        for i,(point,color) in enumerate(loop):
            V.append(tuple(point));C.append((*color,1))
            if j:
                a=start+j*n+i;b=start+j*n+(i+1)%n
                F.append((a-n,b-n,b,a))
    if cap:F.extend([tuple(range(start+n-1,start-1,-1)),tuple(range(len(V)-n,len(V)))])
def slab(p,size,c,b=.024,angle=0,q=None):
    w,d,h=[k*.5 for k in size]
    base=Vector(p);q=q or Matrix.Rotation(angle,3,'Z')
    b=min(b,w*.65,d*.65,h*.65)
    def plane(z,k,t):
        u,v=w-k,d-k;r=max(.001,b-k*.75)
        return [(base+q@Vector((x,y,z)),tone(c,t)) for x,y in [(-u+r,-v),(u-r,-v),(u,-v+r),(u,v-r),(u-r,v),(-u+r,v),(-u,v-r),(-u,-v+r)]]
    if b:rings([plane(-h,b,.48),plane(-h+b,0,.78),plane(h-b,0,1),plane(h,b,1.16)])
    else:rings([plane(-h,0,.74),plane(h,0,1)])
def tube(p,profile,n=16,axis=(0,0,1),offset=0):
    base=Vector(p);q=Vector(axis).to_track_quat('Z','Y')
    rings([[(base+q@Vector((r*cos(tau*i/n+offset),r*sin(tau*i/n+offset),z)),c) for i in range(n)] for z,r,c in profile])
def bar(a,b,r,c,d=None,t=None,n=8):
    v=Vector(b)-Vector(a);tube(a,[(0,r,c),(v.length,t or r,d or c)],n,v)
def orb(p,r,c,n=12):
    tube(p,[(r*z,r*w,tone(c,t)) for z,w,t in [(-.99,.092,.43),(-.71,.7,.59),(-.34,.94,.8),(0,1,.91),(.42,.91,1),(.78,.63,1.14),(.99,.09,1.36)]],n)
def hoop(p,r,w,c,n=32,tilt=0):
    def point(a,b):
        s=(r+w*cos(b));return (p[0]+s*cos(a),p[1]-s*sin(a)*sin(tilt)-w*sin(b)*cos(tilt),p[2]+s*sin(a)*cos(tilt)-w*sin(b)*sin(tilt))
    rings([[(point(tau*i/n,tau*j/8),tone(c,1+.22*cos(tau*j/8))) for j in range(8)] for i in range(n+1)],False)
def finish(name,smooth=True):
    m=bpy.data.meshes.new(name);m.from_pydata(V,[],F);m.update()
    assert not m.validate(),name
    if smooth:m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    attr=m.color_attributes.new(name='Paint',type='BYTE_COLOR',domain='POINT')
    for a,c in zip(attr.data,C):a.color=c
    m.color_attributes.active_color=attr
    obj=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(obj)
    V.clear();F.clear();C.clear()
    return obj

def lantern(x,y,z):
    tube((x,y,z),[(0,.13,wood),(.05,.19,gold),(.1,.15,metal),(.19,.2,glass),(.37,.19,shine),(.44,.165,glass),(.49,.22,metal),(.58,.12,gold),(.66,.01,metal)],8)
    for i in range(4):
        a=tau*i/4
        bar((x+.175*cos(a),y+.175*sin(a),z+.1),(x+.175*cos(a),y+.175*sin(a),z+.48),.016,metal)
def pane(x,y,z,r):
    tube((x,y,z),[(0,r*1.26,wood),(.15,r*1.2,honey),(.16,r,gold),(.17,r,glass)],16,(0,-1,0))
    for a in [0,pi/2,pi/4,-pi/4]:
        bar((x-r*cos(a),y-.21,z-r*sin(a)),(x+r*cos(a),y-.21,z+r*sin(a)),.035,wood)
    hoop((x,y-.23,z),r,.047,gold)
def house(simple):
    slab((0,0,2.19),(5.9,5.5,4.74),milk,.1)
    slab((0,0,.19),(6.24,5.77,1.12),slate,.08)
    for z,h,c in [(.82,.19,wood),(2.79,.18,oak),(4.38,.32,wood)]:
        slab((0,0,z),(6.27,5.77,h),c)
    for wall in range(4):
        a=wall*pi/2;w=2.8 if wall%2 else 2.63;y=-(2.97 if wall%2 else 2.77)
        def beam(x,z,W,D,H,c,off=.06,b=.027):
            u=y-off
            slab((x*cos(a)-u*sin(a),x*sin(a)+u*cos(a),z),(W,D,H),c,b,a)
        for x in [-w,-.98,.98,w]:beam(x,2.62,.2,.23,3.92,oak)
        for x in [-1.81,1.81]:
            beam(x,1.85,1.29,.15,1.53,ink)
            beam(x,1.85,1.1,.12,1.35,glass,.13)
            if simple:continue
            for n in [-1,0,1]:beam(x+.48*n,1.84,.076,.115,1.33,wood,.22)
            for n in [-1,0,1]:beam(x,1.83+n*.54,1.11,.11,.08,wood,.22)
            beam(x,1.1,1.45,.36,.13,honey,.18)
            beam(x,2.59,1.43,.31,.13,oak,.16)
        if simple:continue
        for j in range(3):
            for k in range(6):
                beam((k-2.5)*.998,.04+.26*j,.979,.22,.255,tone(stone,rng.uniform(.55,1.14)),.102)
        for j in range(11):
            x=(j-5)*.515
            beam(x,3.6,.463,.09,1.34,tone(oak,.72+.46*rng.random()),.035)
            beam(x,4.28,.19,.57,.39,wood,.19)
            beam(x,3.99,.15,.33,.14,honey,.15)
    slab((0,-2.89,1.4),(1.77,.16,2.87),wood,.055)
    if not simple:
        for i in range(7):slab(((i-3)*.213,-3,1.54),(.205,.12,2.29),tone(oak,.8+rng.random()*.31))
        for s in [-1,1]:
            for j in range(2):
                slab((s*.53,-3.08,.95+j*1.16),(.65,.1,.108),metal)
                orb((s*.75,-3.13,.95+j*1.16),.056,gold,7)
            lantern(s*1.1,-3.1,2.02)
        hoop((.32,-3.13,1.43),.113,.028,gold,16)
        for j in range(3):slab((0,-3.63+.23*j,.045+.128*j),(2.12-j*.1,.69,.17),stone)
        pane(0,-2.86,3.57,.48)
        for s in [-1,1]:
            for j in range(10):
                p=(s*(2.68-.15*sin(j*1.7)),-2.99,4.11-.165*j)
                orb(p,rng.uniform(.12,.25),tone(moss,.63+.79*rng.random()),6)
    slab((0,0,4.61),(6.85,6.52,.23),ink,.07)
    slab((0,0,4.77),(6.98,6.63,.155),gold,.04)
house(False);finish('Guild')
house(True);finish('GuildFar')
# Each crown sits on the common eave. Silhouettes read at sea level and from the air.
for i in range(8):
    if i in (0,2,4,6):
        n=[24,0,8,0,24,0,12,0][i]
        shape={
         0:[(0,3.43),(.31,3.47),(.5,3.11),(1.11,3.01),(2.18,2.47),(2.96,1.47),(3.22,.6)],
         2:[(0,3.89),(.42,3.88),(1.21,3), (1.52,3),(1.96,3.17),(2.34,3.19),(2.5,2.64),(2.73,2.42)],
         4:[(0,3.66),(.16,4.11),(.43,4.32),(.84,3.6),(1.36,2.94),(2.21,2.36),(2.78,.79)],
         6:[(0,3.81),(.43,3.31),(.65,2.77),(1.64,2.97),(2.63,2.5),(4.03,.54),(4.8,.18)]}[i]
        roof=[tiles,None,slate,None,moss,None,tiles,None][i]
        tube((0,0,0),[(z,r,gold if j in (0,1) else tone(roof,.65+.13*j)) for j,(z,r) in enumerate(shape)],n,offset=pi/n)
        for j in range(12 if i!=2 else 8):
            a=tau*j/(12 if i!=2 else 8)+pi/n
            for k in range(1,len(shape)-1):
                def edge(l):
                    z,r=shape[l];return r*cos(a),r*sin(a),z
                bar(edge(k),edge(k+1),.067,metal,gold,n=6)
            if i==4:
                for k in (3,5):orb(edge(k),.23,milk,8)
            if i==2:
                x,y,_=edge(5)
                slab((x,y,2.64),(.45,.76,.64),stone,.066,a)
                bar((x,y,2.94),(x,y,4.13),.28,aqua,shine,.01,6)
        top=shape[-1][0]
        if i in (0,6):
            hoop((0,0,top+1.17),1.1,.1,gold,40)
            hoop((0,0,top+1.17),1,.048,gold,36,1.15)
            orb((0,0,top+1.17),.46,glass,18)
    elif i in (1,5):
        top=4.95 if i==1 else 2.75
        for s in [-1,1]:
            for j in range(13):
                t=(j+.5)/13
                a=math.atan2(s*top,3.7)
                p=(s*(1-t)*3.7,0,t*top)
                q=Matrix.Rotation(a,3,'Y')
                slab(p,(.65,6.75,.18),tone(tiles if i==1 else honey,.73+.1*(j%3)),.04,q=q)
                if not j%2:slab((p[0],-3.39,p[2]),(.72,.18,.31),metal,.026,q=q)
            bar((s*3.7,-3.36,.03),(0,-3.36,top+.08),.14,gold,n=8)
        for j in range(13):
            t=1-j/13
            slab((0,-2.88,top*(1-t)),(t*7.1,.26,top/13+.07),oak,.036)
        pane(0,-3.07,top*.365,.59)
        if i==5:
            for k in range(3):
                x=1.45;y=-.8+k*1.3
                tube((x,y,0),[(0,.4,metal),(3,.37,oak),(3.3,.52,gold),(4+k*.65,.46,metal),(4.1+k*.65,.65,gold),(4.4+k*.65,.61,ink)],16)
    else:
        top=0
        for j in range(2 if i==3 else 3):
            r=3.48-.66*j
            slab((0,0,top+.67),(r*1.6,r*1.57,1.46),milk,.06)
            for k in range(5):
                v=r+.64-k*.221
                slab((0,0,top+1.08+k*.145),(2*v,2*v,.22),gold if not k else red if i==3 else tiles,.052)
            for s in [-1,1]:
                for h in [-1,1]:
                    bar((s*.77*r,h*.75*r,top),(s*.77*r,h*.75*r,top+1.2),.128,wood,metal)
                    if i==7:bar((s*r,h*r,top+1.15),(s*(r+.92),h*(r+.92),top+2),.19,gold,shine,.014)
            top+=1.72
    tube((0,0,top),[(-.21,.52,ink),(0,.61,gold),(.24,.33,metal),(1.03,.035,shine)])
    finish('Crown'+str(i))
# Open market booth and workshop wheel.
for x in [-2,2]:
    for y in [-1,1]:bar((x,y,-.14),(x,y,3.27),.11,oak,gold)
for j in range(11):
    x=(j-5)*.405;c=red if j%2 else milk
    slab((x,0,3.12),(.402,2.98,.098),c,q=Matrix.Rotation(.19,3,'X'))
    slab((x,-1.44,2.68),(.403,.095,.43),c)
    orb((x,-1.44,2.51),.195,c,8)
slab((0,-.58,.54),(4,.88,1.19),oak)
slab((0,-.58,1.18),(4.42,1.26,.14),honey)
for j in range(3):
    x=(j-1)*1.21
    slab((x,-.61,1.29),(1.16,.83,.17),wood)
    for k in range(11):orb((x+rng.uniform(-.4,.4),-.58+rng.uniform(-.31,.29),1.48+.09*rng.random()),.158,[moss,red,honey][j],7)
for x in [-1.96,1.96]:lantern(x,-1.04,1.83)
finish('Bazaar')
for r in [.42,1.53,1.76]:hoop((0,0,0),r,.093,gold if r!=1.53 else wood,48)
for i in range(12):
    a=i*tau/12
    bar((0,0,0),(1.69*cos(a),0,1.69*sin(a)),.059,wood,honey)
    slab((1.72*cos(a),0,1.72*sin(a)),(.35,.69,.15),oak,q=Matrix.Rotation(-a,3,'Y'))
orb((0,0,0),.28,gold)
finish('Wheel')
tube((0,0,0),[(-.4,.31,slate),(.29,.32,stone),(.34,.25,gold),(.63,.14,wood),(2.94,.1,wood),(3.02,.21,gold),(3.16,.11,metal)])
lantern(0,0,3.13)
finish('Lamp')
# Relic chamber stonework, banded gate and individual vault treasures.
for side in [-1,1]:
    x=side*3.62
    for j in range(12):slab((x,0,j*.451+.135),(1.08,.99,.45),tone(stone,.53+.42*rng.random()),.057)
    for h in [0,.46,4.91,5.31]:
        slab((x,0,h),(1.39,1.25,.255),gold if h in (.46,4.91) else slate,.052)
    lantern(x,-.66,2.39)
for j in range(25):
    a=(j+.5)*pi/25
    for r,w,c in [(3.64,1,stone),(3.03,.19,gold),(4.27,.25,slate)]:
        slab((r*cos(a),0,5.4+r*sin(a)),(w,1.07,r*pi/25*.998),tone(c,.72+.28*rng.random()),.035,q=Matrix.Rotation(-a,3,'Y'))
slab((0,-.62,9.11),(1.13,.39,1.55),metal,.042)
pane(0,-.89,9.11,.43)
finish('Portico')
for j in range(6):
    for k in range(6):
        slab(((k-2.5)*1.99,0,j*1.65+.74),(1.98,1.03,1.638),tone(slate,.53+.66*rng.random()),.073)
for j in range(3):
    slab((0,0,j*4.45+.58),(12,1.35,.29),stone,.055)
    slab((0,0,j*4.45+.43),(12,1.39,.064),gold)
for x in [-4.96,4.96]:
    tube((x,-.53,0),[(-.14,.77,slate),(.37,.76,stone),(.62,.61,gold),(1,.47,metal),(4.71,.46,slate),(5,.58,gold),(5.22,.63,stone),(5.53,.47,metal),(9.12,.39,slate),(9.7,.63,stone)],10)
finish('Wall')
for j in range(6):
    for k in range(6):
        slab(((j-2.5)*2,(k-2.5)*2,-.12),(1.996,1.996,.24),tone(slate,.52+.31*rng.random()),.036)
for r in [3.31,3.5]:
    hoop((0,0,.006),r,.027,gold,48,pi/2)
finish('Floor')
for j in range(-10,11):
    bar((j*.56,0,.03),(j*.56,0,9.85),.11,metal,gold)
for h in [.2,2.4,4.8,7.2,9.6]:slab((0,0,h),(12,.34,.19),gold)
finish('Grate')
tube((0,0,0),[(-.12,1.11,ink),(.14,1.21,slate),(.24,1.11,gold),(.33,.93,stone),(.6,.77,slate),(1.15,.59,metal),(1.21,.8,gold),(1.51,.92,slate),(1.56,.91,gold),(1.63,.76,ink)],16)
for j in range(8):
    x,y=.81*cos(tau*j/8),.81*sin(tau*j/8)
    bar((x,y,.38),(x*.7,y*.7,1.4),.084,gold)
finish('Plinth')
colors=[0xb38eff,0x90edff,0x4dccce,0xff9341,0x87e36f,0xf45d3c,0xc375f5,0x5fecbf]
relics=[]
for i,color in enumerate(colors):
    c=dye(color);n=[8,6,5,12,4,9,3,7][i]
    hoop((0,0,0),.45,.061,metal)
    hoop((0,-.053,0),.434,.026,gold)
    for k in range(n):
        a=tau*k/n+pi/2
        x,z=cos(a),sin(a)
        r=.83 if k%2 or i%2 else .69
        bar((.41*x,0,.41*z),(r*x,0,r*z),.122,gold,c,.009)
        orb((.48*x,-.083,.48*z),.087,c,8)
        if i%3==1:bar((.55*x,0,.55*z),(.72*cos(a+.27),0,.72*sin(a+.27)),.037,gold)
    tube((0,0,0),[(-.19,.21,ink),(.1,.386,c),(.27,.252,tone(c,1.47)),(.31,.128,shine)],max(n,5),(0,-1,0))
    relics.append(finish('Jewel'+str(i)))
bpy.ops.export_scene.gltf(filepath=str(out/'guilds.glb'),export_format='GLB',export_texcoords=False,
    export_vertex_color='ACTIVE',export_materials='NONE',export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression')

if '--icons' in sys.argv:
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=5;s.cycles.device='CPU'
    s.world=bpy.data.worlds.new('Courtyard');s.world.color=(.58,.65,.78)
    s.render.resolution_x=s.render.resolution_y=224;s.render.resolution_percentage=100
    s.render.image_settings.file_format='WEBP';s.render.image_settings.color_mode='RGBA'
    s.render.film_transparent=True;s.render.image_settings.quality=91
    material=bpy.data.materials.new('Paint');material.use_nodes=True
    material.node_tree.links.new(material.node_tree.nodes.new('ShaderNodeVertexColor').outputs[0],material.node_tree.nodes.get('Principled BSDF').inputs[0])
    for mesh in bpy.data.meshes:mesh.materials.append(material)
    for ob in s.objects:ob.hide_render=True
    bpy.ops.object.camera_add(location=(1,-6,1));cam=s.camera=bpy.context.object
    cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.type='ORTHO';cam.data.ortho_scale=1.92
    bpy.ops.object.light_add(type='SUN',rotation=(.87,-.57,0));bpy.context.object.data.energy=4
    for i,o in enumerate(relics):
        o.hide_render=False;s.render.filepath=str(out/('relic%d.webp'%i))
        bpy.ops.render.render(write_still=True);o.hide_render=True
    s.render.image_settings.file_format='JPEG';s.render.film_transparent=False
    s.render.resolution_x=750;s.render.resolution_y=454
    for i in range(8):
        for name,z in [('Guild',0),('Crown'+str(i),4.8)]:
            o=s.objects[name].copy();s.collection.objects.link(o)
            o.hide_render=False;o.location=((i%4-1.5)*10,i//4*17,z)
            o.rotation_euler.z=.26
    cam.location=(0,-27,25);cam.rotation_euler=(Vector((0,8.5,4))-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.ortho_scale=40;s.render.filepath='/tmp/port-buildings.jpg'
    bpy.ops.render.render(write_still=True)
