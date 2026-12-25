"""Find wing surfaces by connectivity, keeping the nearby horns, legs and tail separate."""
import numpy as np

def membranes(mesh,key):
    xyz=np.array([v.co[:] for v in mesh.vertices])
    x,y,z=xyz.T;a=np.abs(x)
    edges=np.array([e.vertices[:] for e in mesh.edges])
    adj=[[] for v in xyz]
    for i,j in edges:
        adj[i].append(j);adj[j].append(i)
    # Clip only the bridge into the torso. Umbra's long trailing points
    # overlap the tail in profile and Cinder's thumbs overlap the skull.
    lo={'fire':-32,'ice':-26,'dark':-36}[key]
    lower=np.where(a>143,-201,lo)
    if key=='dark':lower=np.where(a>182,-201,np.where(y<0,-111,lo))
    region=(a>44)&(y>-210)&(y<290)&(z>lower)
    wing=np.zeros(len(x),dtype=bool)
    for s in [-1,1]:
        queue=[int(np.argmax(s*x))]
        wing[queue[0]]=True
        for i in queue:
            for j in adj[i]:
                if region[j] and not wing[j]:
                    wing[j]=True
                    queue.append(j)
        assert len(queue)>1000
    return wing

def bind(weights,lookup,mesh,mask,key):
    # Use continuous fields after adjacency smoothing. The two surfaces of a
    # membrane need the same weights even if their triangulation is different.
    def ease(t):
        t=min(1,max(0,t))
        return t*t*(3-2*t)
    for i in np.flatnonzero(mask):
        x,y,z=mesh.vertices[int(i)].co
        side='L' if x>0 else 'R'
        a=abs(x)
        # A raised thumb can curl inwards past the shoulder in front view.
        # Keep these points on the wing rather than anchoring them to the body.
        root=ease(((a-44)**2+max(0,z-24)**2)**.5/66)
        if key=='dark':
            # The inner trailing web joins the hip well behind the shoulder.
            root*=1-ease((60-z)/110)*(1-ease((a-72)/150))
        # Blend across a wider region on the trailing web, where vertices
        # are furthest from the wrist and finger pivots.
        back=ease((115-y)/180)
        wrist=ease((a-91+back*23)/(139+back*68))
        fan=ease((a-179+back*16)/(149+back*85))
        row=weights[i]
        row[:]=0
        row[lookup.index('Withers')]=1-root
        row[lookup.index('Wing'+side)]=root*(1-wrist)
        row[lookup.index('Carpus'+side)]=root*wrist*(1-fan)
        row[lookup.index('Fan'+side)]=root*wrist*fan
