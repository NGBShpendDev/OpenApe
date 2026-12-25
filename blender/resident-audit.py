"""Audit the deformations sampled by resident-poses.js on disposable Blender imports."""
import bpy,sys,json,math
from pathlib import Path
from mathutils import Matrix,Quaternion,Vector
root=Path(__file__).resolve().parents[1]
samples=json.loads(Path(sys.argv[sys.argv.index('--')+1]).read_text())
for data in samples:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    path=root/'art'/(data['filename']+'.glb')
    bpy.ops.import_scene.gltf(filepath=str(path),bone_heuristic='BLENDER')
    rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
    bones=rig.data.bones
    glb=path.read_bytes()
    gltf=json.loads(glb[20:20+int.from_bytes(glb[12:16],'little')])
    # The game aliases trainer joints, so match the original skin indices.
    names=[gltf['nodes'][i]['name'] for i in gltf['skins'][0]['joints']]
    assert len(names)==len(data['bones'])
    missing=[n for n in names if n not in bones]
    assert not missing,missing
    meshes=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.vertex_groups and not ('FlipFlop' in o.name or 'FishermansHat' in o.name)]
    assert meshes
    vertices=sum(len(o.data.vertices) for o in meshes)
    loose=sum(not any(g.weight>.001 for g in v.groups) for o in meshes for v in o.data.vertices)
    swap=Matrix.Rotation(math.pi/2,4,'X')
    # Blender imports the skin in armature space. A GLB inverse bind matrix
    # maps from mesh space instead and can include a scale and vertical offset.
    # Use the original joint hierarchy to undo the rest pose in world space.
    bind={}
    def rest(i,parent):
        node=gltf['nodes'][i]
        q=node.get('rotation',[0,0,0,1])
        trs=Matrix.LocRotScale(Vector(node.get('translation',[0,0,0])),Quaternion((q[3],*q[:3])),Vector(node.get('scale',[1,1,1])))
        world=parent@trs
        if 'name' in node:bind[node['name']]=world.inverted_safe()
        for child in node.get('children',[]):rest(child,world)
    for node in gltf['scenes'][gltf.get('scene',0)]['nodes']:rest(node,swap)
    graph=bpy.context.evaluated_depsgraph_get()
    scale=data.get('scale',1)
    extent=[]
    contact=[]
    grips=[]
    for frame in data['frames']:
        def local(t):
            return swap@Matrix([t[j:j+4] for j in range(0,16,4)]).transposed()
        pose={n:local(t)@bind[n]@rig.matrix_world@bones[n].matrix_local for n,t in zip(names,frame['joints'])}
        for b in rig.pose.bones:
            if b.name not in pose:continue
            inv=rig.matrix_world.inverted()
            args={'parent_matrix':inv@pose[b.parent.name],'parent_matrix_local':b.parent.bone.matrix_local} if b.parent and b.parent.name in pose else {}
            b.matrix_basis=b.bone.convert_local_to_pose(inv@pose[b.name],b.bone.matrix_local,invert=True,**args)
        bpy.context.view_layer.update()
        bounds=[(o.matrix_world@v.co).z for o in meshes for v in o.evaluated_get(graph).data.vertices]
        assert all(math.isfinite(z) for z in bounds)
        extent.append(scale*(max(bounds)-min(bounds)))
        contact.append(min(bounds)*scale)
        hands=[local(t).translation for t,alias in zip(frame.get('joints',[]),data['bones']) if alias in ['hand_r','hand_l']]
        if hands:grips.append(scale*min((local(frame['tool']).translation-h).length for h in hands))
    assert not loose and min(extent)>.5 and max(extent)<3.2
    assert len(grips)==len(data['frames']) and max(grips)<.24
    if data['filename'].startswith('story/'):
        assert max(abs(v) for v in contact)<.02, (path.stem,'sole',contact)
        if 'scale' in data:
            assert max(grips)-min(grips)<.001, (path.stem,'unstable grip',grips)
    print('AUDIT',data.get('name') or path.stem,'bones',len(names),'frames',len(extent),'vertices',vertices,'unweighted',loose,
          'lowest vertex (m)',[round(x,3) for x in [min(contact),max(contact)]],
          'vertical spans',round(min(extent),3),round(max(extent),3),'tool joint range',[round(x,3) for x in ([min(grips),max(grips)] if grips else [])])
