"""Pose the current starter sculpts without changing their scenes or game assets."""
import sys,json,bpy
from pathlib import Path
from mathutils import Vector
folder=Path(__file__).resolve().parent
sys.path.insert(0,str(folder.parent/'starters'))
import build
build.render=lambda *args,**kw:None
build.export=lambda *args,**kw:None
for key in ['fire','ice','dark']:
    build.fit(key)
    pose=json.loads(Path(sys.argv[-1]).read_text())[key]
    scene=bpy.context.scene
    rig=bpy.data.objects[key.title()+'Rig']
    mesh=bpy.data.objects[key]
    for s,side in [(1,'L'),(-1,'R')]:
        tip=max((v.co for v in mesh.data.vertices),key=lambda v:s*v.x)
        print('WING',key,side,tuple(round(x,3) for x in tip-rig.data.bones['Fan'+side].head_local))
    scene.render.resolution_x=680;scene.render.resolution_y=420;scene.render.resolution_percentage=100
    scene.cycles.samples=3
    cam=bpy.data.objects.new('Flight review',bpy.data.cameras.new('Flight review'))
    scene.collection.objects.link(cam);scene.camera=cam
    cam.location=(2,-9.5,4.7)
    cam.rotation_euler=(Vector((0,.1,1.65))-cam.location).to_track_quat('-Z','Y').to_euler()
    for label,frame in [('up',25),('glide',60),('ground',0)]:
        angles=pose[frame]
        for name,vec in angles['angles'].items():
            b=rig.pose.bones.get(name)
            if b:b.rotation_mode='XYZ';b.rotation_euler=vec
        for name,vec in angles['scale'].items():rig.pose.bones[name].scale=vec
        scene.render.filepath='/private/tmp/fly-'+key+'-'+label+'.png'
        bpy.ops.render.render(write_still=True)
