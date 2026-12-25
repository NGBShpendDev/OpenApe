"""Feather the shoulder caps and upper thighs into the existing leg chains."""
import numpy as np

def soften(weights, names, mesh, web, key):
    xyz=np.empty(3*len(mesh.vertices),np.float32)
    mesh.vertices.foreach_get('co',xyz)
    x,y,z=xyz.reshape(-1,3).T
    def ramp(t):
        u=np.clip(t,0,1)
        return u*u*(3-2*u)
    # Coordinates in sculpt space, before floor/seat normalization. Keep
    # a fixed strip along the sternum, saddle and spine. Taper out above
    # the elbow, so the joint fold and planted paws keep their weights.
    outer=ramp((abs(x)-14)/48)*ramp((156-abs(x))/41)
    cap=outer*ramp((-z-54)/42)*ramp((z+141)/40)
    free=1-np.asarray(web,dtype=bool).astype(float)
    depth=z/z.min()
    for part,center,radius in [('Fore',114 if key=='fire' else 174,82),('Hind',-32,101)]:
        for side,sign in [('L',1),('R',-1)]:
            col=names.index(part+side)
            # Umbra's folded wing runs down the back of the shoulder.
            # Keep the narrow fold fixed while the scapula slides beneath.
            guard=ramp((-z-77)/31)*ramp((214-y)/60) if key=='dark' and part=='Fore' else 1
            target=guard*.83*cap*free*(sign*x>0)*ramp((radius-abs(y-center))/57)
            extra=np.maximum(0,target-weights[:,col])
            weights*=1-extra[:,None]
            weights[:,col]+=extra
            # Carry the inside of the knee with the outside. The low
            # belly and tail overlap it in profile, so feather medially.
            medial=ramp((abs(x)-18)/37)*ramp((depth-.40)/.19)
            limit=74 if key=='fire' else 109
            zone=ramp((y-limit)/45) if part=='Fore' else ramp((limit-y)/45)*ramp((y+105)/47)
            chain=[col,names.index(part+side+'Shin'),names.index(part+side+'Paw')]
            strength=medial*zone*free*(sign*x>0)*ramp((.84-depth)/.12)
            strength*=1-weights[:,chain].sum(axis=1)
            flex=ramp((depth-.53)/.18)
            weights*=1-strength[:,None]
            weights[:,col]+=strength*(1-flex)
            weights[:,chain[1]]+=strength*flex
            print("CAP",key,part+side,int((extra>.10).sum()))

def relax(weights,mesh,web,src,dst):
    """Blend tight knee folds by surface distance, not vertex count."""
    xyz=np.array([v.co[:] for v in mesh.vertices])
    x,y,z=xyz.T
    a=np.abs(x)
    # Keep leg diffusion away from wing roots and the mouth.
    use=(~web)&(z<-96)&(a>10)&(a<184)&(y>-220)&(y<365)
    i,j=src[use[src]],dst[use[src]]
    # Scale the short edges in the toe and elbow creases more strongly.
    w=1/np.maximum(1,np.sum((xyz[i]-xyz[j])**2,axis=1))
    w/=np.bincount(i,weights=w)[i]
    ids=np.flatnonzero(use)
    blend=np.clip((-z-96)/45,0,1)*np.clip((y+220)/90,0,1)*np.clip((a-10)/25,0,1)
    alpha=(.81*blend[ids])[:,None]
    for _ in range(38):
        avg=np.zeros_like(weights)
        np.add.at(avg,i,w[:,None]*weights[j])
        weights[ids]+=alpha*(avg[ids]-weights[ids])

    # The GLB has four slots per vertex. Fade the last influence as the
    # fifth catches up, instead of switching abruptly from tail to thigh.
    low=np.partition(weights[ids],-5,axis=1)[:,-5,None]
    w=weights[ids]
    gain=np.clip((w-low)/np.maximum(.001,low),0,1)
    trimmed=w*gain
    total=trimmed.sum(axis=1,keepdims=True)
    weights[ids]=np.where(total>.25,trimmed/np.maximum(.25,total),w)

def chest_fold(weights,names,mesh,key):
    if key!='dark':return
    x,y,z=np.array([v.co[:] for v in mesh.vertices]).T
    a=np.abs(x)
    # In the broad chest, diffusion can pull the inner shoulder back
    # with the thigh. Transfer that crossover to the supporting torso.
    chest=np.clip((y-92)/28,0,1)*np.clip((175-y)/41,0,1)
    fade=chest*np.clip((-z-66)/32,0,1)*np.clip((95-a)/27,0,1)
    for bone in ('HindL','HindR','HindLShin','HindRShin','Neck'):
        col=names.index(bone)
        delta=weights[:,col]*fade
        weights[:,col]-=delta
        weights[:,names.index('Withers')]+=delta
