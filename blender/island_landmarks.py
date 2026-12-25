"""Import the Higgsfield/Meshy commissions. Defaults to the archived island_sources folder.
To use other original GLBs pass -- <folder of downloaded GLBs>.
Source Meshy tasks in file order:
01a2ae97-4931-7092-a870-8e5645fe2180
01a2ae97-6105-7445-abf3-a3c5dd99803b
01a2ae97-7b72-727a-b378-41d88e099394
"""
import bpy,sys
from pathlib import Path
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
src=Path(sys.argv[-1]) if '--' in sys.argv else Path(__file__).resolve().parent/'island_sources'
out=Path(__file__).resolve().parents[1]/'art/ports'
out.mkdir(exist_ok=True)
for i,(key,name,size) in enumerate([('45fe2180','idol',4.75),('dd99803b','shipyard',8.1),('8e099394','conservatory',8.6)]):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.import_scene.gltf(filepath=str(src/('meshy-'+key+'.glb')))
    obj=next(o for o in bpy.context.selected_objects if o.type=='MESH')
    bpy.context.view_layer.objects.active=obj
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    assert obj.data.uv_layers and len(obj.data.polygons)>15000
    obj.name=name
    low=Vector([min(v.co[k] for v in obj.data.vertices) for k in range(3)])
    mid=low+obj.dimensions*.5;mid.z=low.z
    factor=size/(obj.dimensions.z if i==0 else max(obj.dimensions.x,obj.dimensions.y))
    for v in obj.data.vertices:v.co=(v.co-mid)*factor
    for m in obj.data.materials:
        for node in m.node_tree.nodes:
            if node.type=='TEX_IMAGE' and node.image:node.image.scale(1024,1024)
            if node.type=='BSDF_PRINCIPLED':
                node.inputs['Roughness'].default_value=.78
                node.inputs['Metallic'].default_value=.09
    lod=obj.copy();lod.data=obj.data.copy();lod.name='Distant'
    bpy.context.collection.objects.link(lod)
    lod.select_set(True)
    mod=lod.modifiers.new('Distant silhouette','DECIMATE');mod.ratio=.135
    bpy.context.view_layer.objects.active=lod
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_format='GLB',export_image_format='JPEG',
        export_jpeg_quality=88,export_animations=False,use_selection=True,export_meshopt_compression_enable=True,
        export_meshopt_extension='EXT_meshopt_compression')
    print('LANDMARK',name,tuple(obj.dimensions),len(obj.data.polygons),len(lod.data.polygons))
    lod.hide_render=True
    obj.location.x=(i-1)*8
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=4;s.cycles.device='CPU'
s.render.resolution_x=870;s.render.resolution_y=338;s.render.resolution_percentage=100
s.world=bpy.data.worlds.new('Sky');s.world.color=(.7,.78,.92)
bpy.ops.object.camera_add(location=(0,-35,13));s.camera=cam=bpy.context.object
cam.rotation_euler=(Vector((0,0,3.3))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO';cam.data.ortho_scale=26
bpy.ops.object.light_add(type='SUN',rotation=(.65,-.5,0));bpy.context.object.data.energy=3.6
s.render.image_settings.file_format='JPEG';s.render.filepath='/tmp/port-commission.jpg'
bpy.ops.render.render(write_still=True)
