"""Blender -b --factory-startup -P blender/crossing.py
One mesh per reusable signal, trade effect and lantern pedestal. Local Z is up.
"""
from pathlib import Path
from math import sin,cos,tau,pi
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
verts,faces,tints=[],[],[]
gold=(1,.51,.11,1)
light=(1,.87,.49,1)
blue=(.04,.18,.2,1)
brass=(.47,.21,.057,1)
def point(x,y,z,c):
    verts.append((x,y,z));tints.append(c)
def band(profile,n=16,offset=(0,0,0)):
    base=len(verts)
    for j,(z,r,c) in enumerate(profile):
        for i in range(n):
            a=tau*i/n
            point(r*cos(a)+offset[0],r*sin(a)+offset[1],z+offset[2],c)
            if j:
                k=base+n*j+i;l=base+n*j+(i+1)%n
                faces.append((k-n,l-n,l,k))
def kite(x,z,w,h,c,angle=0,y=0):
    base=len(verts)
    for u,v,d,col in [(0,h,0,c),(-w,0,0,c),(0,-h,0,c),(w,0,0,c),(0,0,-w*.55,light),(0,0,w*.55,light)]:
        point(x+cos(angle)*u-sin(angle)*v,y+d,z+cos(angle)*v+sin(angle)*u,col)
    for i in range(4):
        a=base+i;b=base+(i+1)%4
        faces.extend([(a,b,base+4),(b,a,base+5)])
def finish(name):
    m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update()
    attr=m.color_attributes.new(name="Tint",type='BYTE_COLOR',domain='POINT')
    for v,c in zip(attr.data,tints): v.color=c
    m.color_attributes.active_color=attr
    bpy.context.collection.objects.link(bpy.data.objects.new(name,m))
    verts.clear();faces.clear();tints.clear()

band([(-.1,.49,blue),(.1,.55,brass),(.17,.5,gold),(.24,.38,blue),(.32,.32,blue),(.36,.34,gold),
      (.41,.34,brass),(.46,.24,blue),(.92,.19,blue),(1,.24,gold),(1.07,.24,brass),
      (1.13,.39,blue),(1.19,.45,gold),(1.23,.44,light),(1.23,.35,brass),(1.12,.001,blue)])
for j in range(8):
    a=j*tau/8;x=.34*cos(a);y=.34*sin(a)
    band([(.21,.02,brass),(.32,.062,gold),(.53,.044,blue),(.87,.033,blue),(1.16,.051,gold),(1.34,.004,light)],6,(x,y,0))
finish('FerryLamp')
for count,name in [(12,'Sun'),(4,'Star')]:
    for j in range(count):
        a=tau*j/count
        kite(-.28*sin(a),.28*cos(a),.065 if count==12 else .105,.164 if count==12 else .247,gold,a)
    kite(0,0,.224,.224,light,pi/4)
    kite(0,0,.223,.223,gold)
    finish(name)
kite(0,0,.038,.48,gold)
for s in [-1,1]:
    for i in range(3):
        kite(s*.11,i*.2-.19,.083,.197,light,-s*.65)
finish('Reed')
# The central beacon is a skiff, distinct from the three playable notes.
def facet(outline,c):
    base=len(verts)
    for x,z in outline:point(x,0,z,c)
    hub=len(verts)
    point(sum(x for x,z in outline)/len(outline),-.076,sum(z for x,z in outline)/len(outline),light)
    for j in range(len(outline)):
        faces.append((base+j,base+(j+1)%len(outline),hub))
facet([(-.53,-.09),(-.28,-.33),(.28,-.33),(.53,-.09),(0,-.16)],gold)
facet([(-.36,-.03),(-.06,-.08),(-.06,.37)],light)
facet([(.04,-.08),(.39,-.03),(.04,.52)],gold)
kite(-.015,.16,.018,.39,gold)
kite(0,-.42,.34,.035,light)
finish('Skiff')
kite(0,0,.33,.78,(.13,.83,.48,1))
kite(0,0,.034,.76,gold,0,-.152)
finish('Leaf')
# Silver fish with a tapered body, forked tail and dorsal fin.
band([(-.52,.02,blue),(-.28,.094,(.1,.42,.56,1)),(.08,.2,(.37,.9,1,1)),(.31,.132,light),(.39,.008,blue)],10)
for s in [-1,1]:
    kite(s*.09,-.56,.078,.209,(.26,.77,1,1),s*.55)
    kite(.036,.22,.053,.056,(.012,.032,.065,1),0,s*.17)
kite(.16,-.03,.086,.177,(.06,.35,.54,1),.49)
finish('Minnow')
band([(-.44,.012,brass),(-.19,.16,gold),(.19,.068,light),(.36,.02,light)],5)
finish('Chip')
bpy.ops.export_scene.gltf(filepath=str(Path(__file__).resolve().parents[1]/'art/crossing.glb'),
    export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression',
    export_materials='NONE',export_vertex_color='ACTIVE',export_format='GLB',export_texcoords=False)
