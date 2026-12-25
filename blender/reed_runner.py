"""Bake Meshy task 01a29c19-0c68-72d1-ba75-1ee54f0b0a7b into a metre-scale wildlife GLB.
Pass the downloaded original GLB after --. The model hops as a single body.
"""
import bpy as b,sys
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
b.ops.wm.read_factory_settings(use_empty=True)
b.ops.import_scene.gltf(filepath=sys.argv[sys.argv.index('--')+1])
o=next(o for o in b.context.scene.objects if o.type=='MESH')
b.context.view_layer.objects.active=o
b.ops.object.select_all(action='DESELECT')
o.select_set(True)
o.name='Reed runner'
print('Topology',len(o.data.polygons),len(o.data.uv_layers),o.dimensions)
o.scale*=1.28/o.dimensions.z
b.ops.object.transform_apply(location=True,rotation=True,scale=True)
o.location.z=-min(v.co.z for v in o.data.vertices)
b.ops.object.transform_apply(location=True,rotation=False,scale=False)
for node in o.active_material.node_tree.nodes:
    if node.type=='TEX_IMAGE':
        print('Texture',node.image.size[:])
        node.image.scale(512,512)
        node.image.pack()
o.active_material.use_backface_culling=True
b.ops.export_scene.gltf(filepath=str(root/'art/fieldcraft/runner.glb'),export_format='GLB',use_selection=True,export_image_format='JPEG',export_jpeg_quality=88)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=3
s.render.resolution_x=s.render.resolution_y=420
s.world=b.data.worlds.new('Field')
s.world.color=(.22,.24,.26)
aim=Vector((0,0,.63))
for loc in [(1,-3,4),(-2,2,3)]:
    b.ops.object.light_add(type='AREA',location=loc)
    a=b.context.object
    a.data.energy=210
    a.data.size=2
    a.rotation_euler=(aim-a.location).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add()
s.camera=b.context.object
for i,y in enumerate([-2.15,2.15]):
    s.camera.location=(.51,y,1.05)
    s.camera.rotation_euler=(aim-s.camera.location).to_track_quat('-Z','Y').to_euler()
    s.render.filepath='/private/tmp/runner%d.png'%i
    b.ops.render.render(write_still=True)
