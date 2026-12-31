"""Build Govita's ibex for the original 26-joint WebGL renderer. Run from the project root.
Python 3.12, numpy, scipy, scikit-image, fast-simplification.
"""
import argparse
import struct
from pathlib import Path
import numpy as np
from scipy.interpolate import CubicSpline
from scipy.ndimage import map_coordinates, gaussian_filter
from skimage.measure import marching_cubes
import fast_simplification as fs

parser=argparse.ArgumentParser()
parser.add_argument('--model',choices=['jade','ibex'],default='jade')
model=parser.parse_args().model
jade=model=='jade'

# The body is a single surface. Blend ellipsoids and tapered capsules in a narrow band.
step=.009
origin=np.array([-.95,-.06,-.405])
grid=np.full((252,208,91),.42,'f')
def part(a,b,r,R,k,scale=(1,1,1)):
    a,b=np.array(a),np.array(b)
    s=np.array(scale)
    pad=(max(r,R)+k+.035)*s
    lo=np.maximum(0,np.floor((np.minimum(a,b)-pad-origin)/step).astype(int))
    hi=np.minimum(grid.shape,np.ceil((np.maximum(a,b)+pad-origin)/step).astype(int))
    bounds=tuple(slice(i,j) for i,j in zip(lo,hi))
    u=grid[bounds]
    q=[(v*step+origin[j]-a[j])/s[j] for j,v in enumerate(np.ogrid[bounds])]
    d=(b-a)/s
    t=np.clip(sum(w*h for w,h in zip(q,d))/(d@d+1e-12),0,1)
    v=np.sqrt(sum((w-h*t)**2 for w,h in zip(q,d)))-r-(R-r)*t
    u[:]=np.minimum(u,v)-.25/k*np.maximum(0,k-np.abs(u-v))**2
def egg(c,r,k=.05):
    part(c,c,min(r),min(r),k,np.array(r)/min(r))
def chain(knots,k=.025,scale=(1,1,1)):
    for a,b in zip(knots,knots[1:]):
        part(a[:3],b[:3],a[-1],b[-1],k,scale)
def mid(x,y,r): return (x,y,0,r)
egg((-.05,.947,0),(.605,.272,.232))
egg((-.385,.997,0),(.297,.244,.217),.09)
egg((.305,.979,0),(.284,.324,.215),.10)
chain([mid(.366,1.05,.229),mid(.55,1.31,.166),mid(.721,1.524,.128)],.09,(1.02,1,.89))
# short upright tail, tawny tuft
chain([mid(-.602,1.109,.057),mid(-.71,1.18,.063),mid(-.758,1.315,.015)],.027,(.89,1,.88))
for sign in (-1,1):
    def leg(x,y,z,r):return x,y,z*sign,r
    egg((.35,.943,.129*sign),(.142,.249,.118),.062)
    chain([leg(.368,.891,.105,.108),leg(.335,.649,.13,.071),leg(.38,.398,.128,.042),
           leg(.381,.347,.127,.043),leg(.361,.149,.13,.027),leg(.37,.108,.131,.038),leg(.397,.059,.13,.031)],.016,(1.03,1,.90))
    egg((-.454,.89,.122*sign),(.183,.257,.129),.062)
    chain([leg(-.468,.911,.126,.132),leg(-.356,.658,.13,.112),leg(-.528,.442,.132,.048),
           leg(-.561,.4,.13,.041),leg(-.498,.147,.13,.03),leg(-.5,.116,.13,.039),leg(-.465,.055,.13,.032)],.013,(1.03,1,.84))
# broad cheekbones, tapered bridge, distinct chin and nose
egg((.823,1.531,0),(.178,.166,.146),.064)
egg((.849,1.461,0),(.144,.132,.137),.038)
chain([mid(.895,1.539,.117),mid(1.042,1.411,.085),mid(1.084,1.366,.077)],.027,(1,1.05,1.04))
chain([mid(.892,1.436,.101),mid(1.031,1.326,.074),mid(1.079,1.319,.05)],.026,(1,1,1.09))
for s in (-1,1):
    egg((.899,1.556,.116*s),(.068,.044,.034),.024)
    egg((.768,1.64,.076*s),(.09,.084,.081),.042)
grid=gaussian_filter(grid,1.17)
p,f,_,_=marching_cubes(grid,0,allow_degenerate=False)
p,f=fs.simplify(p,f,target_count=25800,agg=5)
normals=np.stack([map_coordinates(d,p.T,order=1) for d in np.gradient(grid)],axis=1)
p=p*step+origin
def smooth(a,b,t):
    u=np.clip((t-a)/(b-a),0,1)
    return u*u*(3-2*u)
def unit(v):
    return v/np.maximum(1.e-10,np.linalg.norm(v,axis=-1,keepdims=True))
if jade:
    # The upper face slopes gently down to the envelope.
    x,y,z=p.T
    mask=smooth(.89,1.149,x)
    p[:,1]-=.075*mask
    p[:,2]*=1-.18*mask
    normals[:,0]+=.075/.259*6*np.clip((x-.89)/.259,0,1)*np.clip((1.149-x)/.259,0,1)*normals[:,1]
    normals[:,2]/=1-.18*mask
x,y,z=p.T
sk=np.zeros((len(p),26))
def blend(b,t):
    sk[:]*=1-t[:,None]
    sk[:,b]+=t
sk[:,1]=1
blend(2,smooth(-.32,.26,x))
blend(3,smooth(1.01,1.31,y)*smooth(.05,.48,x))
blend(4,smooth(1.18,1.55,y)*smooth(.34,.63,x))
blend(5,smooth(.628,.815,x+.38*(y-1.48)))
blend(6,smooth(.9,1.036,x)*smooth(1.36,1.293,y+.49*(x-1.076)))
blend(7,smooth(-.59,-.7,x)*smooth(1.03,1.16,y))
for side,first in [(1,9),(-1,18)]:
    for front in [True,False]:
        start=first+(0 if front else 4)
        t=smooth(1.061,.68,y)*smooth(.035,.11,side*z)*smooth(.09,.27,x*(1 if front else -1))
        blend(start,t)
        for j,(a,b) in enumerate([(.747,.552),(.464,.318),(.143,.066)]):
            blend(start+j+1,t*smooth(a,b,y))
vertices=[]
indices=[]
def append(P,F,N,tag,param,binding):
    P=np.asarray(P).reshape(-1,3)
    N=unit(np.asarray(N).reshape(-1,3))
    Q=np.zeros(len(P),dtype='3<i2,2u1,3i1,u1,4u1,4u1')
    assert np.abs(P).max()<2.2
    Q['f0']=np.rint(P*32767/2.2)
    Q['f1'][:,0]=tag
    Q['f1'][:,1]=np.rint(np.clip(param,0,1)*255)
    Q['f2']=np.rint(N*127)
    if np.isscalar(binding):
        Q['f4'][:,0]=binding
        Q['f5'][:,0]=255
    else:
        ids=np.argsort(-binding,axis=1)[:,:4]
        w=np.take_along_axis(binding,ids,axis=1)
        w=np.rint(w/w.sum(axis=1,keepdims=True)*255).astype(int)
        w[:,0]+=255-w.sum(axis=1)
        Q['f4']=ids
        Q['f5']=w
    indices.append(np.asarray(F,dtype=int)+sum(map(len,vertices)))
    vertices.append(Q)
append(p,f,normals,0,1,sk)
# A loft runs along an interpolated 3D centreline. Use elliptical cross sections.
def loft(knots,tag,bone,ref=(0,0,1),rows=19,cols=16,shape=None):
    t=np.linspace(0,1,rows)
    curve=CubicSpline(np.linspace(0,1,len(knots)),knots)
    C=curve(t)
    D=unit(curve(t,1)[:,:3])
    if tag == 90: D[:]=[0,-1,0]  # level base of the cloven hoof
    A=unit(np.cross(D,ref))
    B=unit(np.cross(D,A))
    h=np.arange(cols)*2*np.pi/cols
    a=np.cos(h)[None,:]*C[:,3,None]
    b=np.sin(h)[None,:]*C[:,4,None]
    val=t[:,None]+np.zeros_like(a)
    if shape:a,b,val=shape(a,b,t[:,None],h[None,:])
    P=C[:,None,:3]+A[:,None]*a[:,:,None]+B[:,None]*b[:,:,None]
    N=np.cross(np.roll(P,-1,axis=1)-np.roll(P,1,axis=1),np.gradient(P,axis=0))
    F=[]
    for j in range(rows-1):
        for i in range(cols):
            u=j*cols+i
            v=j*cols+(i+1)%cols
            F.extend([(u,v,u+cols),(u+cols,v,v+cols)])
    for k in range(1,cols-1):
        end=(rows-1)*cols
        F.extend([(0,k+1,k),(end,end+k,end+k+1)])
    append(P,F,N,tag,val.flatten(),bone)
def horn(a,b,t,h):
    v=1+.053*np.sin(2*np.pi*(12*t-2*t*t))*smooth(.93,.56,t)
    return a*v,b*v,t+np.zeros_like(a)
def ear(a,b,t,h):
    return a,b-.034*np.sin(np.pi*t)*np.cos(h)**2,smooth(.24,.87,np.sin(h))*smooth(.12,.36,t)*smooth(.99,.81,t)
def hoof(a,b,t,h):
    return a,b,t+0*a
for s,ix in [(1,8),(-1,17)]:
    if jade:
        # Continuous scroll with a tapered inner point, leaving the ear visible.
        loft([(.817,1.608,.074*s,.088,.074),(.741,1.774,.124*s,.118,.091),
              (.576,1.899,.191*s,.122,.092),(.383,1.912,.245*s,.11,.084),
              (.222,1.823,.286*s,.091,.074),(.151,1.661,.314*s,.079,.065),
              (.18,1.512,.333*s,.062,.05),(.285,1.448,.337*s,.044,.032),
              (.39,1.495,.335*s,.028,.019),(.393,1.603,.334*s,.014,.011),
              (.347,1.648,.33*s,.001,.001)],35,5,rows=92,cols=24)
        loft([(.79,1.539,.103*s,.026,.028),(.734,1.556,.20*s,.053,.023),
              (.68,1.598,.281*s,.063,.021),(.63,1.66,.347*s,.036,.015),
              (.595,1.701,.381*s,.001,.001)],65,ix,ref=(-1,0,0),rows=20,cols=20,shape=ear)
    else:
        # Cotter-like ridges follow the arc of a pair of swept ibex horns.
        loft([(.804,1.605,.071*s,.083,.07),(.765,1.752,.105*s,.083,.066),
              (.641,1.885,.168*s,.068,.054),(.463,1.957,.232*s,.055,.041),
              (.277,1.94,.293*s,.041,.03),(.119,1.839,.34*s,.024,.019),
              (.031,1.706,.362*s,.001,.001)],35,5,rows=82,cols=22,shape=horn)
        loft([(.786,1.546,.106*s,.032,.032),(.728,1.543,.189*s,.064,.029),
              (.665,1.547,.286*s,.071,.025),(.588,1.576,.369*s,.045,.016),
              (.515,1.607,.426*s,.001,.001)],65,ix,ref=(-1,0,0),rows=17,cols=20,shape=ear)
    for center,joint in [(.372,ix+4),(-.493,ix+8)]:
        for zoff in [-.022,.022]:
            z=(.13+zoff)*s
            loft([(center,.097,z,.032,.015),(center+.017,.063,z,.043,.023),
                  (center+.042,.017,z,.055,.024),(center+.043,.001,z,.052,.023)],
                 90,joint,rows=8,cols=12,shape=hoof)
    if jade: continue
    # side locks and beard
    for j in range(3):
        off=.022*j
        loft([(1.025-off,1.335,(.042-off*.4)*s,.038,.026),
              (1.012-off,1.235,(.046-off*.54)*s,.043,.024),
              (.966-off*1.24,1.149-off*1.5,(.037-off*.5)*s,.032,.015),
              (.902-off,1.127-off*1.24,(.064-off)*s,.001,.001)],120,6,rows=12,cols=10)
if not jade:
    loft([(1.05,1.313,0,.046,.054),(1.039,1.226,0,.049,.041),
          (.995,1.114,0,.041,.036),(.906,1.057,.013,.002,.001)],120,6,rows=18,cols=16)
    # A little tuft on the poll
    for j in (-1,0,1):
        loft([(.79,1.632,.033*j,.063,.043),(.865,1.697,.033*j,.045,.03),
              (.923,1.696,.037*j,.027,.022),(.978-.018*abs(j),1.654,.042*j,.001,.001)],145,5,rows=12,cols=10)
V=np.concatenate(vertices)
I=np.vstack(indices)
assert len(V)<65536 and I.max()<len(V) and np.all(V['f5'].sum(axis=1)==255)
out=Path('public') / (model+'.bin')
out.write_bytes(struct.pack('<4sII',b'GOAT',len(V),I.size)+V.tobytes()+I.astype('<u2').tobytes())
print(len(V),'vertices,',len(I),'triangles,',out.stat().st_size,'bytes')
