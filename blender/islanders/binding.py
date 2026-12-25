"""Custom joint maps for the four warden species. All pivots in game metres."""
import bpy
from mathutils import Vector
def ramp(x,lo,hi):
    a=max(0,min(1,(x-lo)/(hi-lo)))
    return a*a*(3-2*a)
def bind(o,i):
    rig=bpy.data.armatures.new('Guardian')
    arm=bpy.data.objects.new('Warden',rig)
    bpy.context.collection.objects.link(arm)
    bpy.ops.object.select_all(action='DESELECT')
    arm.select_set(True);bpy.context.view_layer.objects.active=arm
    bpy.ops.object.mode_set(mode='EDIT')
    def joint(name,x,z,y,parent='Core'):
        b=rig.edit_bones.new(name)
        b.head=(x,-z,y);b.tail=(x,-z,y+.25)
        if parent:b.parent=rig.edit_bones[parent]
    joint('Core',0,0,0,None)
    for s,k in [(-1,'R'),(1,'L')]:
        if i<2:
            joint('Fin'+k,s*(.66 if i==0 else .49),1.27 if not i else -.14,.53 if not i else 2.62)
            joint('Tip'+k,s*(2.05 if not i else 1.48),1.15 if not i else -.25,.49 if not i else 2.9,'Fin'+k)
        if i==2:
            joint('Arm'+k,.96*s,.64,1.63)
            joint('Claw'+k,1.65*s,.79,2.63,'Arm'+k)
        if i>=2:
            for j,z in enumerate([1.33,.51,-.62,-1.37] if i==2 else [.94,-1.3]):
                joint('Leg'+k+str(j),s*(1.02 if i==2 else .36),z,1.13 if i==2 else 1.59)
                if i==3:joint('Knee'+k+str(j),.38*s,z,.73,'Leg'+k+str(j))
    if i==0:
        joint('Tail',0,-.25,.6);joint('Barb',0,-1.8,1.24,'Tail')
    if i==1:joint('Silk',0,-.12,2.24)
    if i==3:joint('Neck',0,.91,2.35)
    bpy.ops.object.mode_set(mode='OBJECT')
    groups={b.name:o.vertex_groups.new(name=b.name) for b in rig.bones}
    for v in o.data.vertices:
        x,y,h=v.co;z=-y;a=abs(x);k='R' if x<0 else 'L'
        w={}
        def split(name,child,f,t):
            w[name]=f*(1-t);w[child]=f*t
        if i<2:
            f=ramp(a,.44,.99) if i==0 else ramp(a,.39,.72)*ramp(h,4.48,3.98 if a<.89 else 5.3) if a<.89 else 1
            split('Fin'+k,'Tip'+k,f,ramp(a,1.4,2.7) if not i else ramp(a,.96,2.1))
            if i==0:split('Tail','Barb',(1-f)*ramp(z,.27,-.89),ramp(z,-1.36,-2.5))
            else:w['Silk']=(1-f)*ramp(h,2.19,1.25)
        elif i==2:
            f=ramp(h,1.37,1.88)*ramp(a,.76,1.26)
            if h>2.43 and a<1.26:f=max(f,ramp(h,2.43,2.91)*ramp(z,.25,.65))
            split('Arm'+k,'Claw'+k,f,ramp(h,2.32,2.98))
            j=0 if z>.92 else 1 if z>-.07 else 2 if z>-1.0 else 3
            w['Leg'+k+str(j)]=(1-f)*ramp(h,1.36,.71)*ramp(a,.57,.99)
        else:
            w['Neck']=ramp(h,2.12,3.12)*ramp(z,-.13,.69)
            j='0' if z>-.1 else '1'
            split('Leg'+k+j,'Knee'+k+j,ramp(h,1.89,1.01),ramp(h,1.01,.43))
        w['Core']=1-sum(w.values())
        assert min(w.values())>-.00001
        for name,weight in w.items():
            if weight>.00001:groups[name].add([v.index],weight,'REPLACE')
    o.parent=arm
    mod=o.modifiers.new('Skin','ARMATURE');mod.object=arm
    return arm
