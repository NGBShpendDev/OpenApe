"""Rest coordinates in fractions of height, +X left, -Y forward."""
import bpy,bmesh
from mathutils import Vector

def ramp(x,a,b):
    t=max(0,min(1,(x-a)/(b-a)))
    return t*t*(3-2*t)

def prepare(o,n,out):
    person=n in ('raven','otter')
    bird=n=='raven'
    if n=='grove':
        # The source has an open UV island on the front of the cap. Stitch
        # its boundary and mirror the neighbouring gills into the new faces.
        bm=bmesh.new();bm.from_mesh(o.data)
        bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.000002)
        front=[edge for edge in bm.edges if edge.is_boundary and
               all(-.065<v.co.x<.025 and v.co.y<-.11 and .80<v.co.z<.86 for v in edge.verts)]
        assert len(front)==11
        faces=bmesh.ops.holes_fill(bm,edges=front,sides=11)['faces']
        assert faces
        uv=bm.loops.layers.uv.active
        for f in faces:
            f.smooth=True
            for l in f.loops:
                x,y,z=l.vert.co
                u=max(0,min(1,(x+.056)/.076))
                v=max(0,min(1,(-y-.139)/.14))
                l[uv].uv=(.198+.058*v-.018*u,.085-.056*v-.011*u)
        bmesh.ops.triangulate(bm,faces=faces)
        bm.to_mesh(o.data);bm.free()
    if bird:
        bm=bmesh.new();bm.from_mesh(o.data)
        # Remove a filament left hanging from the extended glove.
        debris=[v for v in bm.verts if abs(v.co.x)>.183 and v.co.z<.76]
        bmesh.ops.delete(bm,geom=debris,context='VERTS')
        bmesh.ops.delete(bm,geom=[e for e in bm.edges if e.calc_length()>.4],context='EDGES')
        bm.to_mesh(o.data);bm.free()
    for mat in o.data.materials:
        mat.name=n+' hide'
        for node in mat.node_tree.nodes:
            if node.type=='TEX_IMAGE':
                node.image.scale(1280,1280)
            if node.type=='BSDF_PRINCIPLED':
                node.inputs['Metallic'].default_value=.16 if n=='scarab' else .035
                node.inputs['Roughness'].default_value=.51 if n in ('scarab','kraken') else .71
    data=bpy.data.armatures.new('Skeleton')
    arm=bpy.data.objects.new(n+'Rig',data)
    bpy.context.collection.objects.link(arm)
    bpy.ops.object.select_all(action='DESELECT')
    arm.select_set(True);bpy.context.view_layer.objects.active=arm
    bpy.ops.object.mode_set(mode='EDIT')
    def joint(name,x,h,z,parent='Core'):
        b=data.edit_bones.new(name)
        b.head=(x,-z,h);b.tail=(x,-z,h+.08)
        if parent:b.parent=data.edit_bones[parent]
    sides=[(-1,'R'),(1,'L')]
    if person:
        shoulder=.783 if bird else .733
        parent=None
        for key,h in zip(['pelvis','spine_01','spine_03','spine_05','neck_01','head'],[.455,.535,.62,shoulder-.043,shoulder+.022,shoulder+.068]):
            joint(key,0,h,-.018,parent);parent=key
        for s,k in sides:
            k='_'+k.lower()
            joint('clavicle'+k,.049*s,shoulder,-.016,'spine_05')
            joint('upperarm'+k,.131*s,shoulder,-.016,'clavicle'+k)
            joint('lowerarm'+k,.283*s,shoulder,-.016,'upperarm'+k)
            joint('hand'+k,.423*s,shoulder,-.013,'lowerarm'+k)
            joint('thigh'+k,.064*s,.459,-.015,'pelvis')
            joint('calf'+k,.068*s,.239,-.002,'thigh'+k)
            joint('foot'+k,.071*s,.063,-.034,'calf'+k)
    else:
        joint('Core',0,0,0,None)
        face={'owl':(.60,.15),'fox':(.58,.23),'kraken':(.5,.13),'scarab':(.55,.19),'grove':(.51,.02),'bat':(.73,.16)}[n]
        joint('Head',0,*face)
        for s,k in sides:
            x,h,z={'owl':(.14,.56,-.043),'fox':(.112,.56,.08),'kraken':(.043,.54,.14),
                   'scarab':(.127,.596,-.013),'grove':(.105,.56,.01),'bat':(.155,.706,.024)}[n]
            joint('Arm'+k,x*s,h,z)
            joint('Tip'+k,(x+.103 if n in ('kraken','grove') else .47)*s,h-.166 if n=='kraken' else h,z,'Arm'+k)
            x,h,z={'owl':(.063,.38,.08),'fox':(.056,.51,.184),'kraken':(.042,.465,.085),
                   'scarab':(.127,.466,-.03),'grove':(.043,.44,0),'bat':(.138,.683,.164)}[n]
            joint('Claw'+k,x*s,h,z)
            if n=='bat':joint('Knee'+k,.073*s,.39,.148)
        if n in ('fox','owl'):joint('Tail',0,.28,-.15)
    bpy.ops.object.mode_set(mode='OBJECT')
    groups={b.name:o.vertex_groups.new(name=b.name) for b in data.bones}
    for v in o.data.vertices:
        x,y,h=v.co;z=-y;a=abs(x);k='L' if x>0 else 'R'
        weights={}
        def take(key,w):
            weights[key]=(1-sum(weights.values()))*w
        def blend(w,keys,values,margins):
            for j,t in reversed(list(enumerate(values))):
                f=ramp(t,*margins[j])
                weights[keys[j+1]]=w*f;w*=1-f
            weights[keys[0]]=w
        if person:
            k='_'+k.lower()
            f=ramp(a,.083,.159)*ramp(abs(h-shoulder),.137,.053)
            blend(f,[part+k for part in ('clavicle','upperarm','lowerarm','hand')],[a]*3,[(.085,.166),(.242,.328),(.378,.445)])
            leg=(1-f)*ramp(h,.508,.357)*ramp(a,0,.04)
            blend(leg,[part+k for part in ('thigh','calf','foot')],[h,h],[(.304,.173),(.098,.038)])
            blend(1-f-leg,['pelvis','spine_01','spine_03','spine_05','neck_01','head'],[h]*5,
                [(.48,.58),(.565,.665),(.642,shoulder), (shoulder,shoulder+.062),(shoulder+.038,shoulder+.091)])
        else:
            if n=='kraken':
                f=ramp(h,.6,.393)
                take('Head',ramp(h,.43,.638))
                # The middle pair meet along the beak. Blend between the
                # two roots so shared strands follow both sides of the lash.
                grip=(1-sum(weights.values()))*f*ramp(a,.19,.061)
                fraction=ramp(x,-.074,.074)
                weights['ClawL']=grip*fraction
                weights['ClawR']=grip*(1-fraction)
                tip=ramp(h,.382,.141)
            elif n=='grove':
                take('Head',ramp(h,.46,.706))
                take('Claw'+k,ramp(h,.48,.22)*ramp(a,.005,.084))
                f=ramp(a,.103,.186)*ramp(h,.722,.639)
                tip=ramp(a,.18,.268)
            else:
                if n=='bat':
                    take('Knee'+k,ramp(h,.42,.25)*ramp(z,.04,.115))
                    take('Claw'+k,ramp(a,.073,.195)*ramp(z,.07,.155)*ramp(h,.81,.648))
                    f=ramp(a,.116,.294)*max(ramp(z,.149,.04),ramp(h,.728,.848),ramp(a,.34,.452))
                elif n=='scarab':
                    take('Claw'+k,ramp(h,.52,.333)*ramp(a,.12,.205))
                    f=ramp(a,.13,.244)*ramp(h,.419,.517)
                else:
                    take('Tail',ramp(z,-.065,-.237)*ramp(h,.504,.308))
                    take('Claw'+k,ramp(h,.462,.276)*ramp(z,-.012,.096)*ramp(a,.005,.052))
                    f=ramp(a,.128,.223)
                tip=ramp(a,.335,.652)
            power=(1-sum(weights.values()))*f
            weights['Arm'+k]=power*(1-tip)
            weights['Tip'+k]=power*tip
            if n not in ('grove','kraken'):
                take('Head',ramp(h,face[0]-.055,face[0]+.109)*ramp(z,face[1]-.131,face[1]+.013))
            take('Core',1)
        # Four normalized weights per glTF vertex, including the lower LOD.
        best=sorted(((w,key) for key,w in weights.items() if w>.0001),reverse=True)[:4]
        total=sum(w for w,key in best)
        for w,key in best:groups[key].add([v.index],w/total,'REPLACE')
    o.parent=arm
    mod=o.modifiers.new('Skin','ARMATURE');mod.object=arm
    o.select_set(True)
    lod=o.copy();lod.data=o.data.copy();bpy.context.collection.objects.link(lod)
    lod.name='Simple'+n;lod.data.name=lod.name
    lod.select_set(True)
    mod=lod.modifiers.new('Distant','DECIMATE');mod.ratio=.31 if person else .245
    bpy.context.view_layer.objects.active=lod
    bpy.ops.object.modifier_move_up(modifier=mod.name)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    for m in (lod,o):
        assert m.data.uv_layers and all(v.groups for v in m.data.vertices)
    bpy.ops.export_scene.gltf(filepath=str(out/(n+'.glb')),use_selection=True,export_format='GLB',export_image_format='JPEG',
        export_jpeg_quality=88,export_animations=False,export_skins=True,export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression')
    print('RIG',n,len(data.bones),len(lod.data.polygons),flush=True)
    lod.hide_render=True
    for b in arm.pose.bones:
        b.rotation_mode='XYZ'
        s=1 if b.name.endswith(('L','_l')) else -1
        if b.name.startswith('upperarm'):b.rotation_euler.y=s*1.32
        elif b.name.startswith('lowerarm'):b.rotation_euler.z=-s*(1.12 if s>0 else .39)
        elif b.name.startswith('thigh'):b.rotation_euler.x=s*.24
        elif b.name.startswith('calf'):b.rotation_euler.x=-.23
        elif b.name.startswith('Arm'):b.rotation_euler.y=s*(.32 if n=='kraken' else -.26)
        elif b.name.startswith('Tip'):b.rotation_euler.y=-s*.24
        elif b.name.startswith('Claw'):b.rotation_euler.x=.24
        elif b.name.lower()=='head':b.rotation_euler.z=.19
        elif b.name=='Tail':b.rotation_euler.z=.27
    bpy.context.view_layer.update()
    return arm
