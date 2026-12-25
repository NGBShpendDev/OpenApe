"""Bake linear, wrapping ground height fields with Blender -b --factory-startup -P blender/terrain.py."""
from pathlib import Path
import bpy
import numpy as np

size=768
rng=np.random.default_rng(75427)
Y,X=np.indices((size,size))/size
def noise(n,x=X,y=Y,m=None):
    m=m or n
    a=x*n
    b=y*m
    u=np.floor(a).astype(int)
    v=np.floor(b).astype(int)
    grid=rng.standard_normal((n,m))
    def mix(s,t,w):
        return s+(t-s)*w*w*(3.-2.*w)
    return mix(*[mix(grid[u%n,i%m],grid[(u+1)%n,i%m],a-u) for i in [v,v+1]],b-v)

# Organic changes in moisture and plant density over the banks.
warp=noise(4)*.016+noise(10)*.006
x=X+warp
y=Y+noise(7)*.014
moisture=sum(w*noise(n,x,y) for n,w in [(5,.125),(11,.096),(23,.065),(44,.051),(89,.027),(149,.02),(282,.013)])
# Folded shale bedding with fractures and eroded edges. Vertical projection
# keeps these seams facing up on both cliff axes.
h=Y+X*.125+noise(5)*.046+noise(12)*.019+noise(25)*.006+noise(85)*.002
phase=16*h
ledge=np.mod(phase,1.)
rock=.17*np.sin(phase*2*np.pi)+.1*(ledge-.5)+.13*noise(9,x,y)+.053*noise(54,x,y)+.058*noise(17,X,h,108)
rock-=.21*np.exp(-450*(ledge-.76)**2)
grit=noise(203)*.067+noise(324)*.032+rng.standard_normal(X.shape)*.033
rock+=grit*.74
# Pack rounded river pebbles with occluded contact rims in the third channel.
silt=.052*noise(24)+.044*noise(66)+.051*noise(151)+grit
for _ in range(2400):
    a,b=rng.integers(size,size=2)
    scale=1.6+16*rng.random()**4
    aspect=.39+.61*rng.random()
    angle=rng.random()*np.pi
    co,si=np.cos(angle),np.sin(angle)
    r=int(scale*1.4)+1
    dy,dx=np.mgrid[-r:r+1,-r:r+1]
    rho=np.hypot((dx*co+dy*si)/aspect,dy*co-dx*si)/scale
    rho+=.098*moisture[(b+dy)%size,(a+dx)%size]
    silt[(b+dy)%size,(a+dx)%size]+=(rng.uniform(.13,.43)*np.maximum(0,1-rho**2)**.67-.17*np.exp(-55*(rho-1)**2))
image=bpy.data.images.new('Soil moisture, bedding and alluvium',size,size,float_buffer=True)
image.colorspace_settings.name='Non-Color'
fields=[.5+moisture,.5+rock,.45+silt,np.ones_like(X)]
image.pixels.foreach_set(np.clip(np.stack(fields,axis=-1),0,1).astype('f').ravel())
image.file_format='WEBP'
image.filepath_raw=str(Path(__file__).resolve().parents[1]/'art'/'world'/'bedding.webp')
image.save()
