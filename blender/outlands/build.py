"""Blender 5.3. Shared brass waystones of the high road. Z up, forward -Y."""
from pathlib import Path
import sys
root=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(root/'blender/islanders'))
from metal import *
bpy.ops.wm.read_factory_settings(use_empty=True)
blue=dye(0x244261)
def plinth(x,y,r,h):
    tube((x,y,0),[(-.32,r,ink),(.3,r,slate),(.36,.95*r,stone),(.45,.81*r,slate),(.52,.81*r,gold),(.56,.7*r,ink),(h,.56*r,blue),(h+.14,.71*r,metal),(h+.24,.74*r,gold),(h+.31,.58*r,ink)],10)
def roof(z,r):
    tube((0,0,z),[(0,r,gold),(.14,r,ink),(.38,.62*r,tiles),(.44,.64*r,metal),(.81,.34*r,blue),(1.02,.17*r,gold),(1.71,0.01,shine)],8)
def rays(z,r,n):
    for j in range(n):
        a=tau*j/n
        tube((0,0,z),[(r-.11,.13,metal),(r+.15,.13,gold),(r+(.81 if j%3==0 else .4),.01,shine)],5,(cos(a),0,sin(a)))
def lantern(z,r):
    tube((0,0,z),[(0,r,metal),(.15,r,gold),(.22,r*.75,shine),(1,r*.75,glass),(1.14,r,gold)],8)
    for i in range(8):bar((r*.76*cos(i*pi/4),r*.76*sin(i*pi/4),z),(r*.76*cos(i*pi/4),r*.76*sin(i*pi/4),z+1.14),.05,metal)
plinth(0,0,1.75,1.7)
for j in range(8):
    a=tau*j/8
    bar((cos(a)*1.4,sin(a)*1.4,.27),(cos(a)*.95,sin(a)*.95,2.1),.12,metal,gold)
for a,r in [(pi/2,1.98),(.63,1.72),(-.6,1.55)]:
    hoop((0,0,4),r,.105,gold,48,a)
hoop((0,0,4),1.09,.078,milk,36,pi/2)
rays(4,2,24)
orb((0,0,4),.64,aqua,20)
dial=finish('Orrery')
for s in [-1,1]:
    x=s*3.4
    plinth(x,0,1.27,4.45)
    for z in [1.1,3.95,4.85]:slab((x,0,z),(1.94,1.94,.28),gold,.08)
    tube((x,0,5),[(0,.87,slate),(.4,.61,blue),(2.1,.06,aqua)],6)
    for i in range(7):
        a=(i+.5)*pi/14
        slab((x*cos(a),0,4.77+3.4*sin(a)),(1.08,1.3,.74),stone if i%2==0 else slate,.07,q=Matrix.Rotation(-a*s,3,'Y'))
    for i in range(4):slab((x,-.745,1.74+i*.55),(.35,.12,.35),gold,.036,q=Matrix.Rotation(pi/4,3,'Y'))
hoop((0,-.82,7.56),.93,.107,gold,36,pi/2)
orb((0,-.82,7.56),.57,aqua)
arch=finish('Pass')
plinth(0,0,1.86,2.53)
lantern(2.83,.94)
roof(3.97,1.7)
for s in [-1,1]:
    for i in range(3):
        x=(1.61+.52*i)*s
        tube((x,0,0),[(-.3,.48,ink),(.44,.43,slate),(3.6-.81*i,.32,tiles),(4.5-.85*i,.014,aqua)],6,(.14*s,0,1))
watch=finish('Lantern')
bpy.ops.export_scene.gltf(filepath=str(root/'art/outlands.glb'),export_format='GLB',export_texcoords=False,export_vertex_color='ACTIVE',export_materials='NONE',export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression')
mat=bpy.data.materials.new('Enamel');mat.use_nodes=True
mat.node_tree.links.new(mat.node_tree.nodes.new('ShaderNodeVertexColor').outputs[0],mat.node_tree.nodes.get('Principled BSDF').inputs[0])
for o,x in [(dial,-8.8),(arch,0),(watch,9.1)]:
    o.location.x=x;o.data.materials.append(mat)
    print(o.name,len(o.data.polygons))
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=4;s.cycles.device='CPU'
s.render.resolution_x=1250;s.render.resolution_y=470;s.render.resolution_percentage=100
s.world=bpy.data.worlds.new('Sky');s.world.color=(.36,.45,.59)
bpy.ops.object.camera_add(location=(2,-40,10));s.camera=cam=bpy.context.object
cam.rotation_euler=(math.radians(81.5),0,.05);cam.data.type='ORTHO';cam.data.ortho_scale=27
bpy.ops.object.light_add(type='SUN',rotation=(.85,-.55,0));bpy.context.object.data.energy=4.4
s.render.image_settings.file_format='JPEG';s.render.filepath=str(root/'previews/outlands/waystones.jpg')
bpy.ops.render.render(write_still=True)
