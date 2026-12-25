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
    xyz=np.array([v.co[:] for v in mesh.vertices])
    for sign,side in [(1,'L'),(-1,'R')]:
        idx=np.flatnonzero(mask&(sign*xyz[:,0]>0))
        x,y,z=xyz[idx].T
        a=np.abs(x)
        # The wrist is elevated. Measure span along the radius rather than
        # slicing the web vertically, especially on the raised thumb.
        def ramp(value):
            return np.clip(value,0.,1.)
        arm=np.hypot(a-44,np.maximum(0,z-15))
        root=1-np.exp(-arm/19.)
        if key=='dark':
            root*=1-ramp((47-z)/138)*np.exp(-np.maximum(a-50,0)/60.)
        span=a+.34*np.maximum(0,z-120)
        wrist=.5+.46*np.tanh((span-165)/132)
        fan=.5+.46*np.tanh((span-222)/143)
        # The trailing tips are a long way from either hinge. At the back
        # of the sail the ribs need to share motion across the whole span.
        back=ramp((138-y)/212)
        back=back*back*(3-2*back)
        wrist+=back*(.50-wrist)*.87
        fan+=back*(.29-fan)*.92
        # Keep the inner web free of finger weights. glTF permits four
        # influences, so these would evict the neck and spine at the join.
        wrist*=ramp((arm-17)/78)
        fan*=ramp((arm-65)/83)
        ids=[lookup.index(k) for k in ('Withers','Wing'+side,'Carpus'+side,'Fan'+side)]
        weights[idx]=0
        weights[np.ix_(idx,ids)]=np.column_stack((1-root,root*(1-wrist),root*wrist*(1-fan),root*wrist*fan))
    # Diffuse across the cut where the connected wing selection ends. Include
    # body vertices on both sides of the cut, never the nearby loose spikes.
    edges=np.array([e.vertices[:] for e in mesh.edges])
    i,j=edges.T
    seam=np.zeros(len(weights),bool)
    seam[edges[mask[i]!=mask[j]].ravel()]=True
    for step in range(12):
        seam[edges[seam[i]|seam[j]].ravel()]=True
    i,j=np.vstack((edges,edges[:,::-1])).T
    src,dst=i[seam[i]],j[seam[i]]
    gain=1./np.maximum(2,np.linalg.norm(xyz[src]-xyz[dst],axis=1))**1.55
    gain/=np.bincount(src,weights=gain)[src]
    for _ in range(48):
        row=np.stack([np.bincount(src,weights=gain*weights[dst,k],minlength=len(weights))
                      for k in range(weights.shape[1])],axis=1)
        weights[seam]=.2*weights[seam]+.8*row[seam]
