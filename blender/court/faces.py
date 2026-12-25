"""Run poses.mjs first. Inspect the same seven morphs in Blender at game scale."""
import bpy,json,os,tempfile
from mathutils import Vector,kdtree
bpy.ops.wm.read_factory_settings(use_empty=True)
data=json.load(open(os.path.join(tempfile.gettempdir(),'court-bind.json')))
for i,key in enumerate(['hero/ape','sage','razz']):
 bpy.ops.import_scene.gltf(filepath=os.path.abspath('art/'+key+'.glb'))
 for o in bpy.context.selected_objects:
  if o.type=='ARMATURE':
   if o.animation_data:
    o.animation_data.action=None
    for track in o.animation_data.nla_tracks:track.mute=True
  elif o.type=='MESH':
   if 'Fishermans' in o.name:o.hide_render=True
   if o.name not in data:continue
   rows=data[o.name];kd=kdtree.KDTree(len(rows))
   for j,row in enumerate(rows):kd.insert(Vector(row[0]),j)
   kd.balance()
   base=o.shape_key_add(name='Basis')
   inv=o.matrix_world.inverted().to_3x3()
   for n,(shape,weight) in enumerate(zip(['Jaw','Round','Spread','Smile','Brow','Blink','Furrow'],[[.94,0,.65,.1,.5,0,0],[.67,0,.6,.93,.8,0,0],[.9,.88,0,0,0,0,1]][i])):
    k=o.shape_key_add(name=shape,from_mix=False)
    for v in o.data.vertices:
     co,j,d=kd.find(o.matrix_world@v.co)
     if d<.00005:k.data[v.index].co+=inv@Vector(rows[j][n+1])
    k.value=weight
 for o in bpy.context.selected_objects:
  if o.parent is None:o.location.x+=(i-1)*.47
s=bpy.context.scene
s.render.engine='CYCLES';s.cycles.samples=5;s.cycles.use_denoising=True
s.world=bpy.data.worlds.new('Studio');s.world.color=(.46,.49,.6)
for p,col,power in [((-.8,-2,3.5),(1,.81,.69),90),((1,1,3),(.6,.9,1),100)]:
 bpy.ops.object.light_add(type='AREA',location=p)
 l=bpy.context.object;l.data.energy=power;l.data.color=col;l.data.size=1.5
 l.rotation_euler=(Vector((0,0,1.8))-l.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-3,1.84));s.camera=bpy.context.object
s.camera.rotation_euler=(Vector((0,0,1.814))-s.camera.location).to_track_quat('-Z','Y').to_euler()
s.camera.data.type='ORTHO';s.camera.data.ortho_scale=1.42
s.render.resolution_x=1320;s.render.resolution_y=440;s.render.filepath=os.path.abspath('previews/court-faces.png')
bpy.ops.render.render(write_still=True)
