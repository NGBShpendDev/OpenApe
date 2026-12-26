"""Run after build.py, passing the image destination after --."""
import bpy,sys
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=bpy.path.abspath("//art/wilds/monuments.glb"))
s=bpy.context.scene
bpy.ops.object.camera_add(location=(22,-67,33))
s.camera=bpy.context.object
s.camera.rotation_euler=(Vector((0,0,6))-s.camera.location).to_track_quat('-Z','Y').to_euler()
s.camera.data.type='ORTHO'
s.camera.data.ortho_scale=72
for j,name in enumerate(['Astral','Rime','Shell','Sun','Bloom','Forge','Wake','Hart']):
 o=bpy.data.objects[name]
 o.location=(((j%4)-1.5)*15,11-(j//4)*22,0)
for o in s.objects:
 if o.name in ('Grotto','Bridge','Arch','Cloud'):o.hide_render=True
s.render.engine='CYCLES'
s.cycles.samples=4
s.cycles.device='CPU'
s.world=bpy.data.worlds.new('Sky')
s.world.color=(.28,.36,.5)
mat=bpy.data.materials.new('Paint')
mat.use_nodes=True
node=mat.node_tree.nodes.new('ShaderNodeVertexColor')
mat.node_tree.links.new(node.outputs[0],mat.node_tree.nodes.get('Principled BSDF').inputs[0])
for o in s.objects:
 if o.type=='MESH':
  o.data.materials.clear();o.data.materials.append(mat)
bpy.ops.object.light_add(type='SUN',rotation=(.6,-.42,-.2))
bpy.context.object.data.energy=3.7
s.display.shading.color_type='VERTEX'
s.display.shading.show_cavity=True
s.display.shading.light='STUDIO'
s.render.resolution_x=1040;s.render.resolution_y=576
s.render.filepath=sys.argv[-1]
s.render.image_settings.file_format='JPEG'
bpy.ops.render.render(write_still=True)
