"""Blender 5.3. Run with -- --study for orthographic joint placement."""
from pathlib import Path
import bpy, sys, math, json
from mathutils import Vector
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
out=here.parents[1]/'art/highborn'
study='--study' in sys.argv
bpy.ops.wm.read_factory_settings(use_empty=True)
masters=[]
for i,record in enumerate(json.loads((here/'sources.json').read_text())):
    name=record['species']
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.import_scene.gltf(filepath=str(here/'source'/record['file']))
    meshes=[o for o in bpy.context.selected_objects if o.type=='MESH']
    assert len(meshes)==1
    obj=meshes[0]
    bpy.context.view_layer.objects.active=obj
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    assert obj.data.uv_layers
    obj.data.name=obj.name=name
    low=Vector([min(v.co[k] for v in obj.data.vertices) for k in range(3)])
    mid=low+obj.dimensions*.5;mid.z=low.z
    factor=1/obj.dimensions.z
    for v in obj.data.vertices:v.co=(v.co-mid)*factor
    obj.data.update();bpy.context.view_layer.update()
    print('FIT',name,len(obj.data.polygons),tuple(round(x,3) for x in obj.dimensions),flush=True)
    masters.append(obj)
    if not study:
        from binding import prepare
        masters[-1]=prepare(obj,name,out)
for i,o in enumerate(masters):
    o.location.x=(i%4-1.5)*2.8
    o.location.z=(1-i//4)*(2.6 if study else 1.4)
    if study:
        side=o.copy();bpy.context.collection.objects.link(side);side.rotation_mode='XYZ';side.rotation_euler.z=math.pi/2;side.location.z+=1.25
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=4;s.cycles.device='CPU'
s.render.resolution_x=2240;s.render.resolution_y=1040 if study else 560;s.render.resolution_percentage=100
s.world=bpy.data.worlds.new('Sky');s.world.color=(.36,.4,.48)
bpy.ops.object.camera_add(location=(0,-40,2.45 if study else 1.22));s.camera=cam=bpy.context.object
cam.rotation_euler=(math.pi/2,0,0);cam.data.type='ORTHO';cam.data.ortho_scale=11.2
bpy.ops.object.light_add(type='SUN',rotation=(.85,-.55,0));bpy.context.object.data.energy=3.8
bpy.ops.object.light_add(type='SUN',rotation=(-1.7,.32,0));bpy.context.object.data.energy=2.6
s.render.image_settings.file_format='JPEG';s.render.filepath='/tmp/hbstudy.jpg' if study else str(here.parents[1]/'previews/highborn/rigs.jpg')
bpy.ops.render.render(write_still=True)
