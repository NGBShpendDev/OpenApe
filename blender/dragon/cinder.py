"""Cinder, an articulated marsh drake. Blender metres, +Y towards the muzzle."""
import bpy, math, random, sys
import numpy as np
from math import sin,cos,pi,sqrt,exp
from mathutils import Vector as V
from pathlib import Path
folder=Path(__file__).resolve().parent
root=folder.parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
rng=random.Random(432)
tau=2*pi
def rgb(c):
    return tuple((x/255)**2.2 for x in bytes.fromhex(c))
def mix(a,b,t):return tuple(i+(j-i)*t for i,j in zip(a,b))
def tint(a,f):return tuple(min(1,c*f) for c in a)
# Tileable cellular scutes with internal ridges, fine pits and asymmetric lips.
def relief():
    n=1024
    y,x=np.mgrid[:n,:n].astype(np.float32)/n
    def noise(k):
        q=np.random.default_rng(47*k).random((k,k)).astype(np.float32)
        u,v=x*k,y*k
        i,j=u.astype(int),v.astype(int)
        a,b=u-i,v-j
        a=a*a*(3-2*a);b=b*b*(3-2*b)
        return ((1-a)*q[j,i]+a*q[j,(i+1)%k])*(1-b)+((1-a)*q[(j+1)%k,i]+a*q[(j+1)%k,(i+1)%k])*b
    m=noise(36)-.5;f=noise(170)-.5
    # Warped Voronoi plates. A broad enamel crown slopes into a deep,
    # narrow suture. The field wraps across both texture boundaries.
    def cells(cols,rows,seed,scatter):
        random=np.random.default_rng(seed)
        locations=random.uniform(-scatter,scatter,(rows,cols,2)).astype(np.float32)
        color=random.random((rows,cols)).astype(np.float32)
        u=x*cols+.18*m+.033*f
        v=y*rows+.22*(noise(29)-.5)+.044*f
        i=np.floor(u).astype(int);j=np.floor(v).astype(int)
        nearest=np.full_like(x,10);second=nearest.copy();speck=np.zeros_like(x)
        for a in (-1,0,1):
            for b in (-1,0,1):
                ix=(i+a)%cols;iy=(j+b)%rows
                delta=locations[iy,ix]
                ds=((u-i-.5-a-delta[:,:,0])**2+(v-j-.5-b-delta[:,:,1])**2).astype(np.float32)
                second=np.minimum(second,np.maximum(nearest,ds))
                speck=np.where(ds<nearest,color[iy,ix],speck)
                nearest=np.minimum(nearest,ds)
        return np.sqrt(second)-np.sqrt(nearest),np.sqrt(nearest),speck
    gap,d,per=cells(19,21,170,.36)
    small,_,_=cells(89,83,121,.41)
    slope=np.clip((gap-.008)/.244,0,1)
    lip=slope*slope*(3-2*slope)
    pores=noise(452)-.5
    h=lip*(.68-.64*d+.22*per+.11*m)+.071*np.minimum(1,small*5)+.058*f+.051*pores
    def image(name,data):
        img=bpy.data.images.new(name,width=n,height=n,alpha=False)
        img.colorspace_settings.name='Non-Color'
        img.pixels.foreach_set(np.ascontiguousarray(np.dstack((*data,np.ones_like(h))),np.float32).ravel())
        img.filepath_raw=str(folder/(name+'.png'));img.file_format='PNG';img.save();img.pack()
        return img
    dx,dy=[(np.roll(h,1,i)-np.roll(h,-1,i))*4.6 for i in (1,0)]
    l=np.sqrt(1+dx*dx+dy*dy)
    soot=noise(9)*.32+noise(48)*.28+noise(220)*.28+noise(530)*.12
    patina=np.clip(.14+soot*.5+lip*(.085+.23*per)+h*.46+pores*.133,.08,1)
    return (image('Scute relief',(.5+.5*dx/l,.5+.5*dy/l,.5+.5/l)),
        image('Scale pigment',(patina,patina,patina)),
        image('Keratin',tuple(np.clip(.13+soot*1.07+.1*np.cos(x*2*pi*85+noise(15)*3),.04,1) for _ in range(3))),h)
normal,pigment,keratin,heights=relief()
materials=[]
def material(name,rough,metal,scutes=0,emit=None):
    mat=bpy.data.materials.new(name);mat.use_nodes=True;mat.use_backface_culling=False
    tree=mat.node_tree;p=tree.nodes.get('Principled BSDF').inputs
    p['Metallic'].default_value=metal;p['Roughness'].default_value=rough
    a=tree.nodes.new('ShaderNodeVertexColor');a.layer_name='Pigment';a.location=(-400,250)
    if emit or name=='Cornea and tooth':
        tree.links.new(a.outputs[0],p['Base Color'])
    else:
        tex=tree.nodes.new('ShaderNodeTexImage');tex.image=pigment if name=='Petrol scales' else keratin;tex.location=(-790,520)
        blend=tree.nodes.new('ShaderNodeMixRGB');blend.blend_type='MULTIPLY';blend.inputs[0].default_value=1
        blend.location=(-180,420)
        tree.links.new(a.outputs[0],blend.inputs[1]);tree.links.new(tex.outputs[0],blend.inputs[2]);tree.links.new(blend.outputs[0],p['Base Color'])
    if scutes:
        tex=tree.nodes.new('ShaderNodeTexImage');tex.image=normal;tex.location=(-725,-170)
        node=tree.nodes.new('ShaderNodeNormalMap');node.location=(-345,-140)
        node.inputs['Strength'].default_value=scutes
        tree.links.new(tex.outputs['Color'],node.inputs['Color']);tree.links.new(node.outputs[0],p['Normal'])
    if emit:
        p['Emission Color'].default_value=(*rgb(emit),1);p['Emission Strength'].default_value=1.7
    materials.append(mat)
    return len(materials)-1
leather=material('Petrol scales',.87,0,.82)
horn=material('Ridged keratin',.82,0,.63)
web=material('Smoked indigo membrane',.84,0,.26)
eye=material('Lime iris',.22,.01,0,'0c1002')
gloss=material('Cornea and tooth',.21,.05)
skin=rgb('292e31');dark=rgb('0c111a');teal=rgb('383f42');tan=rgb('383638')
light=rgb('595869');bone=rgb('766b67');black=rgb('080607');copper=rgb('49494b');gold=rgb('f2a94a')
membrane=rgb('494052');ink=rgb('161625');gum=rgb('60222a')
verts=[];faces=[];indices=[];uv=[];colors=[];weights=[]
bones={}
def joint(name,p,parent=None):
    bones[name]=(V(p),parent);return name
def point(p,w,c,u,v):
    verts.append(tuple(p));colors.append((*c,1));uv.append((u,v))
    weights.append({w:1} if isinstance(w,str) else w)
    return len(verts)-1
def face(mat,*ids):
    faces.append(ids);indices.append(mat)
def grid(prev,row,mat,flip=False):
    if prev is None:return
    for j in range(len(row)-1):
        q=(prev[j],prev[j+1],row[j+1],row[j])
        face(mat,*(q[::-1] if flip else q))
def blend(a,b,t):return {a:1-t,b:t} if a!=b else {a:1}
def smooth(ws,x):
    if x<=ws[0][0]:return ws[0][1]
    for (s,a),(e,b) in zip(ws,ws[1:]):
        if x<=e:return blend(a,b,(x-s)/(e-s))
    return ws[-1][1]
def tube(path,radii,w,c,end=None,n=9,mat=horn,groove=0,flat=1):
    ps=list(map(V,path));prev=None;run=0
    axis=(ps[-1]-ps[0]).normalized()
    side=axis.cross(V((0,0,1)) if abs(axis.z)<.83 else V((0,1,0))).normalized()
    for k,p in enumerate(ps):
        t=k/(len(ps)-1)
        if k:run+=(p-ps[k-1]).length
        axis=(ps[min(k+1,len(ps)-1)]-ps[max(0,k-1)]).normalized()
        side=(side-axis*axis.dot(side)).normalized()
        up=axis.cross(side);row=[]
        r=max(.0002,radii[k]);col=mix(c,end or c,t)
        for j in range(n+1):
            a=tau*j/n
            f=1+groove*(.49*cos(a*5)+.51*sin(t*36))
            q=p+(side*cos(a)+up*sin(a)*flat)*r*f
            row.append(point(q,w[k] if isinstance(w,list) else w,tint(col,.82+.15*sin(a)+.13*cos(a*4)+.12*t),j/n*tau*max(radii)/.55,run/.55))
        if not k:face(mat,*row[:-1][::-1])
        grid(prev,row,mat);prev=row
    face(mat,*row[:-1])
def ell(p,r,w,c,mat=leather,n=12,m=7,tilt=0,yaw=0):
    from mathutils import Euler
    rot=Euler((tilt,0,yaw)).to_matrix()
    prev=None
    for i in range(m+1):
        a=(i/m-.5)*(pi-.004);row=[]
        for j in range(n+1):
            b=tau*j/n
            q=V(p)+rot@V((r[0]*cos(b)*cos(a),r[1]*sin(b)*cos(a),r[2]*sin(a)))
            row.append(point(q,w,tint(c,.87+.13*sin(a)+.06*cos(4*b)),j/n*tau*max(r[:2])/.51,i/m*pi*r[2]/.48))
        grid(prev,row,mat);prev=row
def spike(p,d,r,w,c=dark,end=bone,bend=.08,n=9,steps=9):
    p,d=V(p),V(d)
    ts=[i/steps for i in range(steps+1)]
    tube([p+d*t+V((0,-bend*sin(pi*t),bend*.65*sin(t*pi*1.5))) for t in ts],
        [r*(1-t)**.84*(1+.063*cos(33*t)) for t in ts],w,c,end,n,horn,.12)
# Ridged overlapping shields with a flared base, keeled centre and pointed end.
def plate(p,across,along,out,w,c,h=.028):
    p=V(p);a=V(across);b=V(along);z=V(out)*h
    prev=None
    for k,(t,width,raise_) in enumerate([(-.72,.29,-.54),(-.38,.89,.32),(.14,1,.71),(.69,.68,.92),(1.2,.025,.22)]):
        row=[]
        for j,f in enumerate([-1,-.54,0,.54,1]):
            q=p+a*width*f+b*t+z*(raise_-.65*abs(f))
            col=tint(c,[.32,.74,1,1.15,1.42][k]*(1-.45*abs(f)))
            row.append(point(q,w,col,j*.085,k*.09))
        grid(prev,row,horn,a.cross(b).dot(z)<0);prev=row
rootbone=joint('Barrel',(0,0,1.12))
joint('Withers',(0,.4,1.25),rootbone)
joint('Neck',(0,.77,1.4),'Withers')
joint('Nape',(0,1.11,1.84),'Neck')
head=joint('Skull',(0,1.31,2.11),'Nape')
jaw=joint('Mandible',(0,1.49,2.054),head)
joint('Breath',(0,2.364,2.034),head)
joint('Rider',(0,-.105,1.7),rootbone)
for i in range(7):
    joint('Tail'+str(i),(0,-.69-.445*i,1.15-.105*i),rootbone if i==0 else 'Tail'+str(i-1))
ws=[(-1.0-.445*i,'Tail'+str(i)) for i in reversed(range(7))]+[(-.55,rootbone),(.2,rootbone),(.56,'Withers'),(.9,'Neck'),(1.19,'Nape'),(1.41,head)]
# Continuous trunk with a compact ribcage and swan-like neck, tapering to a whip.
profile=[(-3.96,.54,.003,.003),(-3.7,.46,.038,.046),(-3.31,.42,.065,.068),(-2.81,.48,.102,.105),(-2.2,.62,.139,.142),(-1.65,.87,.188,.187),(-1.09,1.08,.29,.259),(-.81,1.16,.393,.36),(-.58,1.17,.462,.45),(-.18,1.17,.463,.473),(.15,1.22,.494,.54),(.47,1.27,.511,.569),(.67,1.33,.444,.496),(.87,1.465,.334,.433),(1,1.69,.293,.442),(1.15,1.944,.297,.357),(1.32,2.095,.266,.272),(1.5,2.12,.155,.16),(1.6,2.16,.002,.002)]
def sample(data,y):
    for i,(a,b) in enumerate(zip(data,data[1:])):
        if a[0]<=y<=b[0]+1e-6:
            t=(y-a[0])/(b[0]-a[0])
            return [x+(z-x)*t for x,z in zip(a[1:],b[1:])]
    return data[0][1:] if y<data[0][0] else data[-1][1:]
def bodypoint(y,a):
    z,r,d=sample(profile,y)
    return V((r*sin(a),y,z+d*cos(a)))
prev=None
for i in range(107):
    y=-3.96+5.56*i/106;row=[]
    for j in range(41):
        a=tau*j/40
        c=mix(dark,skin,.42+.24*cos(a)+.22*sin(15*y+3*cos(a))+.11*sin(26*y))
        c=mix(c,tan,max(0,min(1,(-cos(a)-.55)*4))*.86)
        row.append(point(bodypoint(y,a),smooth(ws,y),tint(c,.73+rng.random()*.43),j/40*(2.3+min(1,(y+3.96)*.57)*2.4),y*1.82))
    grid(prev,row,leather);prev=row
for i in range(42):
    y=-3.72+i*.123;z,r,d=sample(profile,y)
    w=smooth(ws,y)
    if y<-.59 or y>.38:
        h=(.115+.19*r+.12*max(0,y-.57))*(.93+.16*cos(i*pi)) * min(1,r*6)
        spike((0,y,z+d-.034),(0,-h*.79,h),min(.085,r*.34),w,skin,copper,.01)
    for s in [-1,1]:
        for j in range(1 if r<.18 else 4):
            a=s*(.46+j*.42+.036*sin(i))
            if -.53<y<.27 and j==0:continue
            p=bodypoint(y,a)
            if r<.07:continue
            plate(p,(cos(a)*r*.248,0,-sin(a)*d*.23),(0,-.097,.007),(sin(a),0,cos(a)),w,
                tint([teal,skin,teal,skin][j],.62+rng.random()*.66),.042 if r>.26 else .024)
    if y>-.95:
        plate(bodypoint(y,pi),(r*.68,0,0),(0,-.091,-.02),(0,0,-1),w,tint(tan,.65+.27*rng.random()),.041)
# Horizontal rings control the cheek taper and the smile. The orbit, eyelids
# and iris are grown directly on the same surface as the skull.
cranium=[(0,.49,.497,.756),(.05,.52,.54,.78),(.14,.541,.58,.743),(.23,.546,.589,.657),(.318,.52,.57,.552),(.397,.478,.51,.414),(.466,.396,.415,.302),(.515,.26,.269,.193),(.543,.003,.004,.003)]
chin=[(-.156,.003,.004,.004),(-.137,.246,.203,.416),(-.102,.386,.311,.597),(-.064,.445,.404,.683),(-.035,.477,.464,.727),(-.012,.486,.477,.751),(0,.477,.449,.716)]
def mask(a,h,data=cranium):
    w,back,front=sample(data,h)
    if h>.515:
        cap=sqrt(max(.00001,(.543-h)/.028))
        w,back,front=.26*cap,.269*cap,.193*cap
    u=sin(a);v=cos(a)
    y=1.598+v*(front if v>0 else back)
    y-=max(0,v)*.051*exp(-((abs(u)-.514)/.29)**2-((h-.2)/.11)**2)
    y+=max(0,v)*.068*exp(-((abs(u)-.496)/.383)**4-((h-.234-.122*abs(u))/.066)**2)
    z=2.032+h+(.052*u*u-.01*v+.006*cos(a*6))*exp(-(h/.145)**2)
    return V((w*u*(1-.159*max(0,v)**4),y,z))
for rows,w in [(cranium,head),(chin,jaw)]:
    prev=None
    nx,ny=(168,69) if w==head else (74,19)
    for i in range(ny+1):
        h=rows[0][0]+(rows[-1][0]-rows[0][0])*sin(i/ny*pi/2) if w==head else rows[-1][0]-(rows[-1][0]-rows[0][0])*cos(i/ny*pi/2)
        row=[]
        for j in range(nx+1):
            a=tau*j/nx
            c=mix(skin,teal,.34+.21*cos(4*a)+.12*sin(22*h))
            p=mask(a,h,rows)
            # Polar UVs avoid texture pinching along the crown.
            dist=(1-i/ny if w==head else i/ny)
            u=sin(a)*dist*1.61
            v=cos(a)*dist*1.96
            n=V((sin(a),cos(a),h*3)).normalized()
            p+=n*(float(heights[int(v*1024)%1024,int(u*1024)%1024])-.43)*.008
            row.append(point(p,w,tint(c,(.39+.56*min(1,abs(h)*14))*(.92+.18*rng.random())),u,v))
        grid(prev,row,leather,True);prev=row
    face(horn,*row[:-1][::-1])
ell((0,1.622,2.035),(.483,.739,.042),head,black,horn,36,12)
ell((0,1.67,2.015),(.412,.642,.042),jaw,gum,horn,32,10)
for s in [-1,1]:
    lid=joint('Lid'+str(s),mask(.483*s,.193),head)
    def orbit(t,a):
        # Upper arc taller than lower, with lifted outer corners.
        x=cos(a);z=sin(a)
        h=.193+(.048 if z>0 else .063)*t*z*(1-.34*x*x)+.032*x*t
        b=.483+.179*t*x+.019*t*z
        p=mask(s*b,h)
        normal=V((s*sin(b),cos(b),.31*(h-.21)))
        return p,normal
    def lens(t,a):
        p,n=orbit(t,a)
        return p+n*(.009+.043*(1-t*t))-V((s*.018*(1-t*t),0,0))
    def iris(a):
        # Slightly nasal gaze, with rounded vertical pupils.
        return .353/sqrt((cos(a))**2+(.423*sin(a)+.24*cos(a))**2)
    prev=None
    for i in range(23):
        row=[]
        for j in range(113):
            a=tau*j/112;pupil=iris(a)
            f=max(0,(i-10)/12)
            t=pupil*max(.0001,min(1,i/9))+(1-pupil)*f
            t+=.01 if i==10 else 0
            c=mix(rgb('cadd61'),rgb('406922'),min(1,t*t+.37*sin(a)))
            c=tint(c,(.81+.26*rng.random()+.1*cos(a*60+t*2))*(.79-.43*sin(a)))
            if i<=9:c=rgb('04050a')
            if i>19:c=tint(c,[.59,.24,.02][i-20])
            row.append(point(lens(t,a),lid,c,j/112,t))
        grid(prev,row,gloss if i<=10 else eye,s<0);prev=row
    prev=None
    for i,(t,offset) in enumerate([(.975,.011),(1,.015),(1.06,.02),(1.18,.015),(1.36,.009),(1.59,.004),(1.79,-.011)]):
        row=[]
        for j in range(65):
            a=tau*j/64;p,n=orbit(t,a)
            c=[black,dark,dark,tint(skin,.72),skin,skin,skin][i]
            row.append(point(p+n*(offset+max(0,sin(a))*.024*sin(i*pi/6)),head,c,j/64*1.63,i*.055))
        grid(prev,row,leather,s<0);prev=row
    for t,a,r in [(.57,1.57+s*.57,.008),(.41,1.57+s*.92,.003)]:
        ell(lens(t,a),(.88*r,r,1.24*r),lid,(2.9,3.2,3.4),gloss,14,8)
    # Small recessed nares angled up from the nose.
    p=mask(s*.146,.081)
    ell(p,(.037,.008,.018),head,dark,leather,18,10,-.04,-s*.24)
    ell(p+V((s*.003,.01,0)),(.025,.006,.011),head,black,horn,16,8,-.04,-s*.24)
    # Flexible, blunt leaf-shaped ears. Two smaller earlets echo the sweep.
    for x,y,z,dx,dy,dz,r in [(.357,1.449,2.344,.211,-.595,.367,.151),
            (.172,1.423,2.483,.061,-.279,.165,.092),
            (.456,1.448,2.216,.267,-.275,.117,.104),
            (.429,1.461,2.121,.188,-.201,-.058,.066)]:
        ts=[j/18 for j in range(19)]
        tube([(s*(x+t*dx+.044*sin(t*pi)),y+t*dy,z+t*dz) for t in ts],
            [r*max(.00001,1-t*t)**.78*(.91+.09*sin(pi*t)) for t in ts],head,skin,teal,20,leather,0,.78)
# Staggered, raised osteoderms follow the slope of the face and brow.
# Keep the rim down inside the dermis, letting the keel catch side light.
def scute(a,h,rx,ry,height):
    pos=mask(a,h)
    right=(mask(a+.003,h)-mask(a-.003,h)).normalized()
    up=(mask(a,h+.002)-mask(a,h-.002)).normalized()
    n=up.cross(right).normalized()
    first=None
    c=tint(teal,.71+rng.random()*.44)
    for r,level in [(1,-.009),(.87,.001),(.61,.65*height),(.09,height)]:
        row=[]
        for j in range(9):
            q=j*pi/4
            v=sin(q);u=cos(q)*(.96+.21*v)
            p=pos+right*(u*rx*r)+up*(v*ry*r+.28*ry*(1-r))+n*level
            row.append(point(p,head,tint(c,.43+.64*(1-r)+.13*u),.42+u*r*.052,.5+v*r*.07))
        grid(first,row,leather,True);first=row
    face(leather,*first[:-1][::-1])
for s in [-1,1]:
    for j in range(11):
        scute(s*(.071+.02*cos(j*4)),.122+j*.035,.022+.005*sin(j),.03,.009+.001*j)
    for j in range(7):
        scute(s*(.344+.11*j),.283+.014*j+.011*cos(j*3),.031,.021,.005)
    for j in range(9):
        for k in range(3):
            a=1.04+.108*j+.048*(k%2)
            scute(s*a,.143+.057*k+.012*sin(j+k*3),.027,.026,.009)
    for j in range(7):
        scute(s*(.254+.103*j),.071+.005*j,.021,.015,.004)
for j in range(12):
    y=1.262+j*.083
    z=sample([(1.26,2.447),(1.45,2.531),(1.59,2.55),(1.79,2.51),(1.956,2.433),(2.082,2.378),(2.18,2.285)],y)[0]
    spike((0,y,z-.012),(0,-.105,.153-j*.005),.059-j*.002,head,skin,teal,.008,10)
for s in [-1,1]:
    sign='L' if s>0 else 'R'
    def side(p):return V((s*p[0],p[1],p[2]))
    for front in [False,True]:
        key=('Fore' if front else 'Hind')+sign
        p,knee,heel,toe=map(side,[(.328,.509,1.308),(.523,.303,.754),(.512,.619,.234),(.525,.741,.116)] if front else
            [(.316,-.606,1.226),(.532,-.281,.762),(.506,-.913,.398),(.5,-.674,.12)])
        joint(key,p,'Withers' if front else rootbone)
        joint(key+'Shin',knee,key);joint(key+'Paw',heel,key+'Shin')
        r=.275 if front else .349
        tube([p+V((0,0,.19)),p,p.lerp(knee,.28),p.lerp(knee,.67),knee,knee.lerp(heel,.34),knee.lerp(heel,.65),heel,toe],
            [.092,r*.93,r,r*.74,r*.67,r*.72,r*.65,.147,.154],
            [key]*4+[blend(key,key+'Shin',.63),key+'Shin',key+'Shin',blend(key+'Shin',key+'Paw',.5),key+'Paw'],
            skin,dark,18,leather)
        ell(p.lerp(knee,.32),(r*.83,r*1.19,r*1.26),key,skin,leather,17,10,-.25)
        ell(toe,(.194,.239,.117),key+'Paw',skin,leather,15)
        for j in range(4):
            t=j-1.5
            d=V((t*.089,.117+.066*(1-abs(t)),0))
            q=toe+d
            ell(q,(.061,.133,.067),key+'Paw',teal,leather,10,6,0,-t*.14)
            tube([q+V((0,.076,.021)),q+V((.01*t,.135,.016)),q+V((.022*t,.198,-.025)),q+V((.029*t,.226,-.106))],
                [.043,.039,.023,.001],key+'Paw',dark,bone,9)
        for j in range(3):
            q=p.lerp(knee,.22+.208*j)+V((s*r*.8,0,.032))
            plate(q,(0,.157,0),(s*.018,0,-.114),(s,0,0),key,teal,.048)
        spike(knee,(s*.118,-.184,.084),.081,key,skin,bone,.01)
        spike(heel,(s*.046,-.115,.037),.049,key+'Paw',skin,bone,.01)
    # Five wing digits radiate from the carpus. Camber is modelled between
    # each pair of struts, with scalloped free edges and secondary veins.
    shoulder,elbow,wrist=map(side,[(.32,.408,1.572),(1.069,-.114,1.905),(1.955,.673,2.48)])
    arm=joint('Wing'+sign,shoulder,'Withers')
    fore=joint('Carpus'+sign,elbow,arm)
    finger=joint('Fan'+sign,wrist,fore)
    tube([shoulder,shoulder.lerp(elbow,.29),shoulder.lerp(elbow,.74),elbow,elbow.lerp(wrist,.23),elbow.lerp(wrist,.69),wrist],
        [.165,.193,.141,.124,.115,.074,.087],[arm,arm,arm,blend(arm,fore,.52),fore,fore,finger],skin,teal,16,leather)
    spike(wrist,(s*.071,.202,.189),.073,finger,dark,bone,-.009)
    spike(elbow,(s*.023,-.326,.137),.071,arm,skin,bone,.014)
    for j in range(6):
        p=elbow.lerp(wrist,.08+.14*j)
        spike(p,(s*.021,.04,.164-.014*j),.048-j*.003,fore,skin,copper,.008,7,5)
    tips=[side(p) for p in [(4.065,.145,1.83),(3.747,-1.148,1.507),(2.975,-1.848,1.183),(1.937,-2.025,1.03),(1.117,-1.74,.96),(.344,-1.15,1.11)]]
    def ray(i,t):
        q=wrist.lerp(tips[i],t)
        q.z+=sin(pi*t)*(.319-.028*i)
        q.y+=sin(pi*t)*(.208-.036*i)
        q.x+=s*sin(pi*t)*.112
        if i==5:
            q=wrist.lerp(elbow.lerp(side((.34,-.83,1.226)),max(0,2*t-1)),min(1,2*t))
        return q
    def skinning(i,t):
        if i!=5:return finger
        return smooth([(0,finger),(.5,arm),(1,rootbone)],t)
    for i in range(5):
        ts=[j/16 for j in range(17)]
        tube([ray(i,t) for t in ts],[(.061 if i==0 else .043)*(1-.91*t) for t in ts],finger,skin,light,9,leather)
        tube([ray(i,t)+V((0,0,.039*(1-t))) for t in ts],[.009*(1-.89*t) for t in ts],finger,tan,copper,6)
        def panel(t,u):
            q=ray(i,t).lerp(ray(i+1,t),u)
            scallop=sin(pi*u)*t**5
            q.y+=scallop*(.288-.016*i);q.x-=s*.174*scallop
            q.z+=.155*scallop-t*(.106+.085*sin(t*pi))*sin(pi*u)+t*.018*sin(10*pi*u+t*4)
            return q
        prev=None
        for k in range(18):
            t=max(.003,k/17);row=[]
            for j in range(19):
                u=j/18
                q=panel(t,u)
                w={finger:1-u}
                other=skinning(i+1,t)
                for b,weight in ({other:1} if isinstance(other,str) else other).items():w[b]=w.get(b,0)+weight*u
                heat=sin(pi*u)**.55*(.35+.63*sin(pi*t*.92))*(.77+.2*sin(16*t+6*u)+.08*sin(60*u))
                c=mix(ink,membrane,heat)
                if k==17:c=mix(c,tan,.42)
                row.append(point(q,w,tint(c,.91+rng.random()*.17),u*1.2,t*2.7))
            grid(prev,row,web,s>0);prev=row
        for k in range(0 if i==4 else 6):
            u0=k%2;t0=.21+k*.102
            ts=[j/7 for j in range(8)]
            tube([panel(t0+.258*t,u0+(.29+.027*k)*t*(1-2*u0))+V((0,0,.008)) for t in ts],
                 [.009*(1-t*.95) for t in ts],finger,ink,copper,5,web)
        tube([panel(1,j/16) for j in range(17)],[.012]*17,
             [blend(finger,rootbone,j/16) if i==4 else finger for j in range(17)],dark,copper,6)
    # Small triangular axillary sail.
    prev=None
    for i in range(10):
        t=i/9;row=[]
        for j in range(10):
            u=j/9;q=shoulder.lerp(elbow,u).lerp(shoulder.lerp(side((.34,-.83,1.226)),u),t)
            row.append(point(q,blend(arm,rootbone,t),ink,u,t))
        grid(prev,row,web,s<0);prev=row
    # Low tail fin.
    for i in range(5):
        y=-3.73+i*.117;z=sample(profile,y)[0]
        plate((s*.04,y,z),(0,.081,0),(s*(.161-.022*i),-.263,.042),(0,0,1),smooth(ws,y),copper,.024)
# A single painted skin, five surfaces and one hierarchy with local +Y bone axes.
m=bpy.data.meshes.new('Cinder skin')
m.from_pydata(verts,[],faces);m.update()
for mat in materials:m.materials.append(mat)
m.polygons.foreach_set('material_index',indices)
m.polygons.foreach_set('use_smooth',[True]*len(faces))
layer=m.uv_layers.new(name='Scale grain')
layer.uv.foreach_set('vector',[f for loop in m.loops for f in uv[loop.vertex_index]])
attr=m.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
attr.data.foreach_set('color',[f for row in colors for f in row])
ob=bpy.data.objects.new('Cinder',m);bpy.context.scene.collection.objects.link(ob)
armature=bpy.data.armatures.new('Marsh drake')
rig=bpy.data.objects.new('CinderRig',armature);bpy.context.scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
for name,(p,parent) in bones.items():
    b=armature.edit_bones.new(name);b.head=p;b.tail=p+V((0,.125,0))
    if parent:b.parent=armature.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
ob.parent=rig
mod=ob.modifiers.new('Flight muscles','ARMATURE');mod.object=rig
groups={k:ob.vertex_groups.new(name=k) for k in bones}
for i,weight in enumerate(weights):
    for k,val in weight.items():
        if val>.00001:groups[k].add([i],val,'REPLACE')
ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(root/'art/dragon/cinder.glb'),export_format='GLB',use_selection=True,
    export_meshopt_compression_enable=True,export_yup=True,export_animations=False,export_skins=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False)
print('CINDER',len(verts),len(faces),len(bones))
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.samples=8;scene.cycles.use_denoising=True;scene.cycles.max_bounces=3
scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new('Overcast');scene.world.color=(.111,.141,.17)
scene.view_settings.look='AgX - Medium High Contrast'
def aim(o,p):o.rotation_euler=(V(p)-o.location).to_track_quat('-Z','Y').to_euler()
def area(name,p,power,col,size):
    lamp=bpy.data.lights.new(name,'AREA');lamp.energy=power;lamp.color=col;lamp.shape='DISK';lamp.size=size
    o=bpy.data.objects.new(name,lamp);scene.collection.objects.link(o);o.location=p;aim(o,(0,.5,1.3))
area('Amber sun',(4.5,2.7,4.3),635,(1,.80,.56),1.7)
area('Cool sky',(-3,3,5),175,(.65,.86,1),2)
area('Dawn',(-2,-4,5),1380,(1,.42,.18),3)
bpy.ops.mesh.primitive_plane_add(size=500)
bg=bpy.data.materials.new('Slate');bg.use_nodes=True
bg.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.036,.056,.059,1)
bpy.context.object.data.materials.append(bg)
def camera(name,p,target,focal):
    cam=bpy.data.cameras.new(name);cam.lens=focal
    o=bpy.data.objects.new(name,cam);scene.collection.objects.link(o);o.location=p;aim(o,target);return o
portrait=camera('Portrait',(2.046,4.825,3.24),(0,1.65,2.234),63)
dive=camera('Dive',(-1.95,4.34,4.89),(0,1.55,2.28),66)
front=camera('Front',(0,5.1,2.49),(0,1.56,2.225),58)
wide=camera('Flight silhouette',(8,11,6.4),(0,-.4,1.28),53)
rest=camera('Listening',(4.6,7.65,2.47),(0,.69,1.447),59)
scene.camera=portrait;scene.render.resolution_x=1500;scene.render.resolution_y=980
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'Cinder.blend'),compress=True)
if '--render' in sys.argv:
    for name,lens in [('dive',dive),('portrait',portrait),('front',front),('wide',wide),('rest',rest)]:
        if name=='rest':
            for side,s in [('L',1),('R',-1)]:
                for key,angle in [('Wing',.078),('Carpus',.159),('Fan',-.756)]:
                    part=rig.pose.bones[key+side]
                    part.rotation_mode='XYZ';part.rotation_euler.y=-angle*s
                    if key=='Wing':
                        part.scale=(.415,.74,1)
                        part.rotation_euler.z=-.29*s
        scene.camera=lens;scene.render.filepath=str(folder/(name+'.png'))
        bpy.ops.render.render(write_still=True)
