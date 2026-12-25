"""Blender background bake. The centre is left blank for the live level."""
import bpy
from pathlib import Path
from math import pi, sin, cos
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=16
scene.render.film_transparent=True
scene.render.image_settings.color_mode='RGBA'
scene.render.resolution_x=512
scene.render.resolution_y=300
scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new('Atelier')
scene.world.color=(.38,.37,.44)
scene.view_settings.look='AgX - Medium High Contrast'
bpy.ops.object.camera_add(location=(0,0,10))
scene.camera=bpy.context.object
scene.camera.data.type='ORTHO'
scene.camera.data.ortho_scale=6.4
def lamp(pos,power,size,rgb):
    bpy.ops.object.light_add(type='AREA',location=pos)
    ob=bpy.context.object
    ob.rotation_euler=(-ob.location).to_track_quat('-Z','Y').to_euler()
    ob.data.energy=power
    ob.data.size=size
    ob.data.color=rgb
lamp((-3,5,5),820,3.5,(1,.84,.67))
lamp((4,-2,3),410,3,(.67,.87,1))
lamp((4,4,1),730,2,(1,.68,.31))
def metal(rgb,gloss=.8):
    mat=bpy.data.materials.new('Enamel')
    mat.diffuse_color=(*rgb,1)
    mat.metallic=gloss
    mat.roughness=.28
    mat.use_nodes=True
    ports=mat.node_tree.nodes.get('Principled BSDF').inputs
    ports['Base Color'].default_value=(*rgb,1)
    ports['Metallic'].default_value=gloss
    ports['Roughness'].default_value=.28
    return mat
gold=metal((.91,.49,.12))
edge=metal((1,.76,.39))
bronze=metal((.43,.18,.05))
enamel=metal((.009,.039,.05),.25)
jewel=metal((.015,.68,.66),.4)
def finish(m):
    ob=bpy.context.object
    ob.data.materials.append(m)
    return ob
def facet(poly,z,m,thick=.15):
    n=len(poly)
    mesh=bpy.data.meshes.new('Repoussé')
    mesh.from_pydata([(x,y,z) for x,y in poly]+[(sum(x for x,y in poly)/n,sum(y for x,y in poly)/n,z+thick)],[],[(i,(i+1)%n,n) for i in range(n)])
    mesh.materials.append(m)
    scene.collection.objects.link(bpy.data.objects.new('Facet',mesh))
def diamond(x,y,w,h,z,m):
    facet([(x,y+h),(x-w,y),(x,y-h),(x+w,y)],z,m)
bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=1.09,depth=.2)
finish(enamel)
for r,w,z,m in [(1.12,.13,.03,bronze),(1.20,.049,.13,edge),(1.09,.048,.17,gold),(.987,.023,.125,edge)]:
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=w,major_segments=96,minor_segments=12,location=(0,0,z))
    finish(m)
for i in range(48):
    a=i*pi/24
    diamond(1.145*cos(a),1.145*sin(a),.041,.041,.16,edge)
for s in [-1,1]:
    for i in range(5):
        x=3.16-i*.3
        y=1.08-i*.46
        facet([(s*.94,.51-i*.28),(s*(x-.6),y-.16),(s*x,y),(s*(x-.43),y-.55),(s*1.05,-.04-i*.24)],.05-i*.033,[edge,gold,edge,gold,bronze][i],.24)
        facet([(s*1.13,.40-i*.30),(s*(x-.21),y-.11),(s*(x-.58),y-.35)],.22-i*.033,gold)
    for i in range(4):
        a=i*.23
        facet([(s*1.14*cos(a),-1.14*sin(a)),(s*1.53*cos(a-.005),-1.53*sin(a-.005)),(s*1.45*cos(a+.27),-1.45*sin(a+.27)),(s*1.11*cos(a+.35),-1.11*sin(a+.35))],.18,gold)
    facet([(s*.04,1.12),(s*.87,1.53),(s*.61,.85)],.23,edge)
    diamond(s*.85,1.54,.08,.12,.24,gold)
    diamond(s*1.32,.16,.24,.44,.32,edge)
    diamond(s*1.32,.16,.12,.25,.49,jewel)
diamond(0,1.31,.48,.55,.28,gold)
diamond(0,1.31,.21,.30,.48,jewel)
diamond(0,-1.22,.55,.55,.24,edge)
diamond(0,-1.22,.26,.31,.42,jewel)
scene.render.filepath=str(Path(__file__).resolve().parents[1]/'art/hud/ascension.png')
bpy.ops.render.render(write_still=True)
