"""Blender 5.3 | Fit and skin the four Meshy masters. Pass -- --study for front and side views."""
from pathlib import Path
import bpy, sys, math
from mathutils import Vector, Matrix
here=Path(__file__).resolve().parent
out=here.parents[1]/'art/islanders'
out.mkdir(exist_ok=True)
study='--study' in sys.argv
bpy.ops.wm.read_factory_settings(use_empty=True)
masters=[]
for i,(name,key,size) in enumerate([('ray','9f9e5028',7.4),('moth','8c545518',5.75),('crab','82641f96',4.35),('stag','4ae5c1f8',5.25)]):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.import_scene.gltf(filepath=str(here/'source'/('meshy-'+key+'.glb')))
    obj=next(o for o in bpy.context.selected_objects if o.type=='MESH')
    bpy.context.view_layer.objects.active=obj
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    assert obj.data.uv_layers
    obj.name=name
    def fit():
        low=Vector([min(v.co[k] for v in obj.data.vertices) for k in range(3)])
        mid=low+obj.dimensions*.5;mid.z=low.z
        factor=size/(obj.dimensions.z if i==3 else obj.dimensions.x)
        for v in obj.data.vertices:v.co=(v.co-mid)*factor
        obj.data.update();bpy.context.view_layer.update()
    fit()
    print('FIT',name,len(obj.data.polygons),tuple(round(x,3) for x in obj.dimensions))
    for m in obj.data.materials:
        for node in m.node_tree.nodes:
            if node.type=='TEX_IMAGE' and node.image:node.image.scale(1024,1024)
            if node.type=='BSDF_PRINCIPLED':
                node.inputs['Roughness'].default_value=.63
                node.inputs['Metallic'].default_value=.12
    masters.append(obj)
    if not study:
        sys.path.insert(0,str(here))
        from binding import bind
        arm=bind(obj,i)
        obj.select_set(True);bpy.context.view_layer.objects.active=obj
        lod=obj.copy();lod.data=obj.data.copy();bpy.context.collection.objects.link(lod)
        lod.name='Simple'+name
        lod.select_set(True)
        mod=lod.modifiers.new('Reduced','DECIMATE');mod.ratio=.305
        bpy.context.view_layer.objects.active=lod
        bpy.ops.object.modifier_move_up(modifier=mod.name)
        bpy.ops.object.modifier_apply(modifier=mod.name)
        for mesh in (lod,obj):
            assert all(v.groups for v in mesh.data.vertices)
        bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),use_selection=True,export_format='GLB',export_image_format='JPEG',
            export_jpeg_quality=89,export_animations=False,export_skins=True,export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression')
        print('RIG',name,len(arm.data.bones),len(lod.data.polygons))
        lod.hide_render=True
        # Exercise the same parent chains as the live animation before rendering.
        for b in arm.pose.bones:
            b.rotation_mode='XYZ'
            if b.name.startswith(('Fin','Arm')):b.rotation_euler[2 if i!=1 else 1]=(.18 if i==2 else .52)*(1 if 'L' in b.name else -1)
            elif b.name=='Neck':b.rotation_euler.x=.31
            elif b.name.startswith('Leg'):b.rotation_euler.x=.23 if ('L' in b.name[1:])==b.name.endswith('0') else -.23
            elif b.name=='Tail':b.rotation_euler.y=.38
        bpy.context.view_layer.update()
        masters[-1]=arm

for i,o in enumerate(masters):
    o.location.x=(i-1.5)*7.75
    if not study:continue
    side=o.copy();bpy.context.collection.objects.link(side);side.rotation_mode='XYZ';side.rotation_euler.z=math.pi/2;side.location.z=6
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=3;s.cycles.device='CPU'
s.render.resolution_x=1360;s.render.resolution_y=528;s.render.resolution_percentage=100
s.world=bpy.data.worlds.new('Sky');s.world.color=(.54,.61,.73)
bpy.ops.object.camera_add(location=(0,-40,6));s.camera=cam=bpy.context.object
cam.rotation_euler=(math.pi/2,0,0);cam.data.type='ORTHO';cam.data.ortho_scale=31
bpy.ops.object.light_add(type='SUN',rotation=(.85,-.55,0));bpy.context.object.data.energy=3.8
if not study:
    cam.location=(0,-40,10);cam.rotation_euler.x=math.radians(80)
    s.render.resolution_y=292
s.render.image_settings.file_format='JPEG';s.render.filepath='/tmp/isl-boss.jpg'
bpy.ops.render.render(write_still=True)
