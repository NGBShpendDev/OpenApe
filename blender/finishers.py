"""Blender -b --factory-startup -P blender/finishers.py
Small radial ornaments for instanced spell effects. Local +Z is up, -Y faces the camera.
"""
import bpy
from pathlib import Path
from math import sin,cos,tau,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
points=[];faces=[];light=[]
def stroke(path,width,depth=.05,value=1):
    base=len(points)
    for j,(x,z) in enumerate(path):
        a,b=path[max(0,j-1)],path[min(len(path)-1,j+1)]
        dx=b[0]-a[0];dz=b[1]-a[1];r=(dx*dx+dz*dz)**.5 or 1
        k=sin(pi*j/(len(path)-1))**.6
        for edge,v in [(-1,.22),(0,1),(1,.51)]:
            points.append((x+edge*k*width*dz/r,-k*depth*(1-abs(edge)),z-edge*k*width*dx/r))
            light.append(v*value)
        if j:
            for h in range(2):
                i=base+3*j+h
                if j>1:faces.append((i-3,i-2,i))
                if j<len(path)-1:faces.append((i-2,i+1,i))
def stroke_arc(r,a,b,w):
    stroke([(r*sin(a+(b-a)*j/12),r*cos(a+(b-a)*j/12)) for j in range(13)],w,.022)
def save(name):
    m=bpy.data.meshes.new(name)
    m.from_pydata(points,[],faces)
    m.update()
    attr=m.color_attributes.new(name='Light',type='BYTE_COLOR',domain='POINT')
    for i,v in enumerate(light):attr.data[i].color=(v,v,v,1)
    m.color_attributes.active_color=attr
    bpy.context.collection.objects.link(bpy.data.objects.new(name,m))
    points.clear();faces.clear();light.clear()
# Open astrolabe with a star at its focus.
for j in range(4):
    a=j*pi/2
    stroke_arc(.49,a-.69,a+.69,.035)
    stroke([(0,0),(.19*sin(a),.19*cos(a)),(.78*sin(a),.78*cos(a))],.098)
save('magic')
# Reed leaves branch from the spine of the iron blade.
stroke([(0,-.7),(0,.1),(.1,.94)],.079)
for s in [-1,1]:
    for z in [-.51,-.17,.17]:
        stroke([(0,z),(s*.23,z+.19),(s*.37,z+.54)],.074)
save('staff')
# A divided crystal with two hooked prongs.
for s in [-1,1]:
    stroke([(0,-.65),(s*.29,-.08),(0,.82)],.084)
    stroke([(s*.16,-.52),(s*.53,.18),(s*.31,.4)],.051)
stroke([(0,-.38),(0,.02),(0,.35)],.065)
save('elements')
# Cathedral shield and fluted centre.
for s in [-1,1]:
    stroke([(0,-.84),(s*.38,-.36),(s*.51,.35),(0,.59)],.053)
    stroke([(s*.08,-.43),(s*.21,-.04),(s*.32,.32)],.063)
stroke([(0,-.61),(0,.24),(0,.88)],.083)
save('warden')
# Split primary feather.
stroke([(-.19,-.83),(0,-.14),(.07,.52),(.02,.92)],.05)
for j in range(4):
    z=j*.24-.64
    stroke([(0,z),(.24,z+.24),(.26,z+.57)],.076)
    stroke([(0,z+.16),(-.17,z+.35),(-.16,z+.62)],.068)
save('sky')
bpy.ops.export_scene.gltf(filepath=str(Path(__file__).resolve().parents[1]/'art/finishers.glb'),
    export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression',
    export_materials='NONE',export_vertex_color='ACTIVE',export_format='GLB',export_texcoords=False,export_normals=False)
