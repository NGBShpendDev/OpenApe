"""Island metalwork helpers, from the port kit. Blender Z up, -Y forward."""
import bpy,math,sys,random
from pathlib import Path
from math import pi,tau,sin,cos
from mathutils import Vector,Matrix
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

