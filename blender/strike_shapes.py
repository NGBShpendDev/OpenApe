"""Blender 5.3. Run from the game root. Export reusable 1 m VFX shapes.
X right, Z up and -Y forward. Each part uses a baked linear colour gradient."""
import bpy, os
from math import sin, cos, pi
from mathutils import Vector as V
bpy.ops.wm.read_factory_settings(use_empty=True)
parts=[]; vertices=[]; faces=[]; shades=[]
white=(1,1,.88)
def strip(path,width,ramp,n=8,side=(1,0,0),ridge=(0,-1,0)):
    for i in range(n+1):
        u=i/n
        p=V(path(u)); w=max(.0003,width(u))
        start=len(vertices)
        for s,k in [(-1,0),(.18,1),(1,2)]:
            vertices.append(p+V(side)*(s*w)+V(ridge)*(.67*w if k==1 else 0))
            shades.append(ramp(u,k))
        if i:
            for j in [start,start+1]:faces.append((j-3,j-2,j+1,j))
def finish(name):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
    attr=mesh.color_attributes.new(name='Light',type='BYTE_COLOR',domain='POINT')
    for i,c in enumerate(shades):attr.data[i].color=(*c,1)
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
    parts.append(obj);vertices.clear();faces.clear();shades.clear()
def mix(a,b,u):return tuple(x+(y-x)*u for x,y in zip(a,b))
gold=(1,.44,.045);mint=(.14,1,.74);ice=(.26,.79,1)
def sun(u,k):return [(.53,.115,.012),mix(white,gold,u),gold][k]
# A tapered, swept-back blade with two independent bright filaments.
strip(lambda u:(0,.12*sin(u*pi),u),lambda u:.086*sin(pi*u**.6),sun)
for s in (-1,1):
    strip(lambda u:(s*(.146-.12*u*u),.02,.08+.59*u),
          lambda u:.018*sin(pi*u),sun,5)
finish('Reed')
# Surf rolling up and over towards +Z in the game. Foam concentrated on the lip.
for j in range(4):
    a=(j-1.5)*.185
    def water(u,k):return mix([(.005,.055,.31),(.02,.51,.76),(.01,.19,.49)][k],
                              [ice,white,(.08,.91,1)][k],u**3)
    strip(lambda u:(a+.12*u*u,-.36*(1-cos(pi*u*1.2))+.055*j,.12+(.65+.25*cos(3*a))*sin(u*2.36)),
          lambda u:.134*sin(pi*u)**.51,water,10)
    strip(lambda u:(a+.09+.05*u,-.52-.28*u,.97+.12*cos(pi*u+a)),lambda u:.023*sin(pi*u),
          lambda u,k:[ice,white,ice][k],5)
finish('Breaker')
# Offset tongues and a hot inner core.
for j in range(4):
    def heat(u,k):return mix([(1,.15,.004),white,(1,.57,.027)][k],[(.9,.02,.002),(1,.28,.004),(.8,.051,.004)][k],u**.65)
    strip(lambda u:((j-1.5)*.124+.098*sin(u*6+j*.74)*u,-.038*j-.14*u*u,(.68+.45*(j==2)+.11*sin(j*2))*u),
          lambda u:(.142-.01*j)*sin(pi*u**.69),heat)
finish('Flare')
# Half a scalloped kite shield with a gold border, keel and inlaid emerald.
for s in (-1,1):
    def rim(u):return (s*(.49*sin(u*pi*.69)**.72),-.16*sin(pi*u),u-.5)
    strip(rim,lambda u:.026*sin(pi*u)**.38,sun,9)
    for j in range(3):
        strip(lambda u:(s*(.05+.36*u),-.18-.082*sin(pi*u),-.28+.17*j+.38*u**.67),
              lambda u:.048*sin(pi*u),lambda u,k:[(.007,.23,.22),mint,(.02,.49,.28)][k],6,side=(0,0,1))
strip(lambda u:(0,-.3,u-.53),lambda u:.054*sin(pi*u),lambda u,k:[mint,white,(.02,.62,.32)][k])
finish('Bastion')
# Single curved feather with a split vane.
for s in (-1,1):
    for j in range(3):
        strip(lambda u:(.23*u*u+s*.106*sin(u*pi),.09*u,j*.18+(.63-.058*j)*u),
              lambda u:.046*sin(pi*u),lambda u,k:[(.33,.071,.9),mix((.54,.28,1),white,u),(.17,.31,.96)][k],6)
finish('Quill')
# Star needles arranged in a lens with an open centre.
for j in range(8):
    a=j*pi/4
    strip(lambda u:(sin(a)*(.18+u*(.19 if j%2 else .36)),.085*sin(u*pi),cos(a)*(.18+u*(.19 if j%2 else .36))),
          lambda u:.052*sin(pi*u),lambda u,k:[(.048,.25,.89),white,ice][k],4,side=(cos(a),0,-sin(a)))
finish('Nova')
bpy.ops.export_scene.gltf(filepath=os.path.abspath('art/strike-shapes.glb'),export_format='GLB',
    export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_normals=False)
mat=bpy.data.materials.new('Preview');mat.use_nodes=True
nodes=mat.node_tree.nodes;attr=nodes.new('ShaderNodeVertexColor');attr.layer_name='Light'
emit=nodes.new('ShaderNodeEmission');emit.inputs[1].default_value=1.65
mat.node_tree.links.new(attr.outputs[0],emit.inputs[0])
mat.node_tree.links.new(emit.outputs[0],nodes.get('Material Output').inputs[0])
for i,o in enumerate(parts):
    o.location=((i-2.5)*1.32,0,-.48 if i in [0,1,2,4] else 0)
    o.data.materials.append(mat)
bpy.ops.object.camera_add(location=(0,-12,2),rotation=(1.406,0,0))
s=bpy.context.scene;s.camera=bpy.context.object;s.camera.data.type='ORTHO';s.camera.data.ortho_scale=7.9
s.render.engine='CYCLES';s.cycles.samples=3;s.cycles.use_denoising=False
s.render.resolution_x=1080;s.render.resolution_y=220;s.render.resolution_percentage=100
s.render.filepath='/private/tmp/strike-preview/sculpts.png'
bpy.ops.render.render(write_still=True)
