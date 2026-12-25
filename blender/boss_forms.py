"""Four faceted radial crests, in Blender XZ. Runtime controls tint and motion."""
import bpy, os
from math import sin, cos, pi
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
objects=[]
for name,n in [('Forge',12),('Rime',6),('Briar',8),('Umbra',10)]:
    vertices=[]; faces=[]; light=[]
    def point(a,r,y=0):
        return Vector((r*sin(a),y,r*cos(a)))
    def leaf(a,b,c,w):
        # Faceted ridge with a curved spine, no back shell.
        d=(c-a).cross(Vector((0,1,0))).normalized()*w
        i=len(vertices)
        vertices.extend((a,b+d,b+Vector((0,-w*.84,0)),b-d,c))
        light.extend((.26,.49,1,.14,.95))
        for f in ((0,1,2),(0,2,3),(2,1,4),(3,2,4)):
            faces.append(tuple(i+j for j in f))
    for j in range(n):
        t=j*2*pi/n
        def ray(r,s=0,y=0):return point(t+s*2*pi/n,r,y)
        leaf(ray(.58,-.48),ray(.61),ray(.58,.48),.028)
        if name=='Forge':
            leaf(ray(.58),ray(.78,.06),ray(1.06 if j%2==0 else .87,.24),.073)
            leaf(ray(.61,.28),ray(.7,.34),ray(.81,.29),.024)
        elif name=='Rime':
            leaf(ray(.5),ray(.8),ray(1.1),.046)
            for side in [-1,1]:
                leaf(ray(.66),ray(.75,.13*side),ray(.9,.19*side),.035)
                leaf(ray(.72,.46*side),ray(.59,.21*side),ray(.51),.027)
        elif name=='Briar':
            leaf(ray(.53,-.23),ray(.8,.04),ray(.94,.45),.079)
            leaf(ray(.62),ray(.72,-.25),ray(.86,-.57),.038)
            leaf(ray(.68),ray(.84,-.05),ray(1.08,-.28),.025)
        else:
            leaf(ray(.58,-.36),ray(.71),ray(.58,.36),.06)
            leaf(ray(.72),ray(.83),ray(1.07 if j%2 else .94),.032)
            leaf(ray(.76,.26),ray(.78,.46),ray(.76,.68),.018)
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
    colors=mesh.color_attributes.new(name='Light',type='BYTE_COLOR',domain='POINT')
    for i,v in enumerate(light):colors.data[i].color=(v,v,v,1)
    o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);objects.append(o)
bpy.ops.export_scene.gltf(filepath=os.path.abspath('art/boss-forms.glb'),export_format='GLB',
    export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_normals=False)
for i,o in enumerate(objects):
    o.location.x=(i-1.5)*2.4
    mat=bpy.data.materials.new(o.name);mat.use_nodes=True
    nodes=mat.node_tree.nodes
    attr=nodes.new('ShaderNodeVertexColor');attr.layer_name='Light'
    tint=nodes.new('ShaderNodeMixRGB');tint.blend_type='MULTIPLY';tint.inputs[0].default_value=1
    tint.inputs[2].default_value=[(2,.44,.06,1),(.24,1,2,1),(.44,2,.38,1),(1.6,.18,1,1)][i]
    emit=nodes.new('ShaderNodeEmission')
    mat.node_tree.links.new(attr.outputs[0],tint.inputs[1]);mat.node_tree.links.new(tint.outputs[0],emit.inputs[0])
    mat.node_tree.links.new(emit.outputs[0],nodes.get('Material Output').inputs[0]);o.data.materials.append(mat)
bpy.ops.object.camera_add(location=(0,-14,0),rotation=(pi/2,0,0))
s=bpy.context.scene;s.camera=bpy.context.object;s.camera.data.type='ORTHO';s.camera.data.ortho_scale=9.6
s.render.engine='CYCLES';s.cycles.samples=2;s.cycles.use_denoising=False
s.render.resolution_x=880;s.render.resolution_y=230;s.render.resolution_percentage=100
s.render.filepath='/private/tmp/boss-forms.png'
bpy.ops.render.render(write_still=True)
