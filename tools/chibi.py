"""Nặn dê chibi (Sương, Bông). Chạy ở thư mục gốc, chibi trước rồi tới jade:
python3 tools/chibi.py ; python3 tools/jade.py
Cần numpy, scipy, scikit-image, fast-simplification.
"""
import numpy as np, json, struct, sys
from skimage.measure import marching_cubes
import fast_simplification as fs
v=lambda *a:np.array(a,float)
un=lambda a:np.asarray(a,float)/np.linalg.norm(a)
OUT='public/'
def ell(c,r,rot=0):
    c=v(*c); r=v(*r); ca,sa=np.cos(rot),np.sin(rot)
    def f(p):
        q=p-c; q=np.stack([q[...,0]*ca+q[...,1]*sa,-q[...,0]*sa+q[...,1]*ca,q[...,2]],-1)
        k0=np.linalg.norm(q/r,axis=-1); k1=np.linalg.norm(q/(r*r),axis=-1); return k0*(k0-1)/np.maximum(k1,1e-6)
    return f
def cone(a,b,ra,rb):
    a=v(*a); b=v(*b); ab=b-a
    def f(p):
        q=p-a; t=np.clip(q@ab/(ab@ab),0,1); return np.linalg.norm(q-t[...,None]*ab,axis=-1)-(ra+(rb-ra)*t)
    return f
def tube(pts,rad):
    def f(p,param=False):
        best=np.full(p.shape[:-1],9.); T=np.zeros(p.shape[:-1])
        for i in range(len(pts)-1):
            a,b=pts[i],pts[i+1]; ab=b-a; t=np.clip((p-a)@ab/(ab@ab),0,1)
            d=np.linalg.norm(p-a-t[...,None]*ab,axis=-1)-(rad[i]+(rad[i+1]-rad[i])*t)
            m=d<best; best=np.where(m,d,best); T=np.where(m,(i+t)/(len(pts)-1),T)
        return (best,T) if param else best
    return f
def leaf(a,d,face,L,W,th=.016,bend=0,tip=1.):
    a=v(*a); d=un(d); n=un(v(*face)-(v(*face)@d)*d); up=np.cross(n,d)
    def loc(p):
        q=p-a; s=q@d; t=np.clip(s/L,0,1); y=q@up; x=q@n-bend*L*(t*t)+.9*y*y/W*.35; return s,t,x,y,W*np.sin(np.pi*t**.8)**tip+.006
    def f(p,param=False):
        s,t,x,y,w=loc(p); h=th*(1-.72*t**2.2); r=(np.sqrt((y/(w/h))**2+x**2+(s-t*L)**2)-h)*.5
        return (r,np.clip(1.25*(1-np.abs(y)/w),0,1)*np.sin(np.pi*np.clip(t*1.02,0,1))**.5*(x>0)) if param else r
    return f
def smin(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def union(parts):
    def f(p):
        o=None
        for g,k in parts: d=g(p); o=d if o is None else smin(o,d,k)
        return o
    return f
def fib(n):
    i=np.arange(n)+.5; y=1-2*i/n; a=np.pi*(1+5**.5)*i; r=np.sqrt(1-y*y); return np.stack([r*np.cos(a),y,r*np.sin(a)],1)
def spiral(c,a0,turn,R0,R1,z0,z1,r0,r1,side,start=None,pw=1.,zp=1.3,n=54,sy=1.):
    T=np.linspace(0,1,n); an=np.radians(a0+turn*T**.95); R=R0+(R1-R0)*T**pw
    P=np.stack([c[0]+R*np.cos(an),c[1]+sy*R*np.sin(an),side*(z0+(z1-z0)*T**zp)],1)
    if start is not None: P+= (v(start[0],start[1],start[2]*side)-P[0])*((1-T)**3)[:,None]
    return tube(P,r1+(r0-r1)*(1-T)**.75)
def ram(c,a0,turn,R0,R1,r0,r1,side,start,al=50,fwd=.10,n=60,pw=1.):
    # vòng sừng nghiêng ra phía trước mặt để nhìn chéo vẫn thấy cuộn
    T=np.linspace(0,1,n); an=np.radians(a0-turn*T**.96); R=R0+(R1-R0)*T**pw; a=np.radians(al)
    P=np.stack([c[0]-R*np.cos(an)*np.cos(a)+fwd*T,c[1]+R*np.sin(an),side*(c[2]+R*np.cos(an)*np.sin(a)+fwd*.6*T)],1)
    P+=(v(start[0],start[1],start[2]*side)-P[0])*((1-T)**3)[:,None]
    return tube(P,r1+(r0-r1)*(1-T)**.7)
def curve(k,r,n=24):
    from scipy.interpolate import CubicSpline
    k=np.array(k,float); t=np.linspace(0,1,len(k)); T=np.linspace(0,1,n); return tube(CubicSpline(t,k)(T),np.interp(T,np.linspace(0,1,len(r)),r))
TAG=dict(skin=0,wool=20,horn=40,ear=60,hoof=80,leaf=100,scarf=120,bell=140)
NAMES=['root','hips','chest','neck','neck2','head','jaw','tail','earL','f1L','f2L','f3L','f4L','h1L','h2L','h3L','h4L','earR','f1R','f2R','f3R','f4R','h1R','h2R','h3R','h4R']
IX={n:i for i,n in enumerate(NAMES)}
def sm(a,b,t): u=np.clip((t-a)/(b-a),0,1); return u*u*(3-2*u)
def lay(W,b,t): W*=1-t[:,None]; W[:,IX[b]]+=t
def side(P): return [('L',P[:,2]>=0),('R',P[:,2]<0)]
def bind_chibi(r):
    # r: ngưỡng cổ/đầu theo chiều cao, trục chân
    def f(tag,name,P):
        x,y,z=P.T; W=np.zeros((len(P),26)); one=np.ones(len(P))
        if tag=='horn' or (tag=='wool' and name in(0,1)): W[:,IX['head']]=1; return W
        if tag=='wool' and name==3: W[:,IX['tail']]=1; return W
        if tag=='ear':
            for s,m in side(P): t=sm(.0,.10,np.abs(z)-r['ear'])*m; W[:,IX['ear'+s]]+=t; W[:,IX['head']]+=(1-t)*m
            return W
        W[:,IX['chest']]=1; lay(W,'hips',sm(.04,-.24,x)); q=y+.35*(x-.15)*(x>.15)
        for b,(a,c) in zip(('neck','neck2'),r['neck'][:2]): lay(W,b,sm(a,c,q)*sm(-.22,-.02,x))
        if tag in('skin','hoof'): lay(W,'head',sm(*r['neck'][2],q)*sm(-.30,-.10,x))
        if tag=='skin' and r.get('tail'): lay(W,'tail',sm(-.36,-.45,x))
        if tag in('skin','hoof'):
            for s,m in side(P):
                for k,xl in(('f',r['xf']),('h',r['xh'])):
                    d=np.hypot(x-xl,np.abs(z)-r['z']); near=(1. if tag=='hoof' else 1)*sm(r['r']*2.3,r['r']*1.25,d)*m*((x>(r['xf']+r['xh'])/2)==(k=='f'))
                    if tag=='hoof': near=m*((x>(r['xf']+r['xh'])/2)==(k=='f'))*1.
                    near=np.where(y<r['top']*.62,m*((x>(r['xf']+r['xh'])/2)==(k=='f'))*(near>.02),near)
                    t=near*sm(r['top']+.14,r['top']-.05,y); lay(W,k+'1'+s,t)
                    for j,h in enumerate(r['lv']): lay(W,k+str(j+2)+s,t*sm(h+.05,h-.05,y))
        return W
    return f
def rig_chibi(r,head,k):
    J=dict(root=(0,r['hip'],0),hips=(-.18,r['hip']+.02,0),chest=(.03,r['hip']+.02,0),neck=r['nk'][0],neck2=r['nk'][1],head=r['nk'][2],jaw=(head[0]+.15,head[1]-.2,0),tail=r['tl'])
    for s,g in(('L',1),('R',-1)):
        J['ear'+s]=(head[0]-.05,head[1]+.085,r['ear']*g)
        for a,xl in(('f',r['xf']),('h',r['xh'])):
            for j,h in enumerate([r['top']+.05]+r['lv']): J[a+str(j+1)+s]=(xl+(0 if a=='f' else [.0,.02,-.02,0][j]),h,r['z']*g)
    return [[round(float(c),4) for c in J[n]] for n in NAMES]
RIGS={}
def build(name,G,head,eye,step=.011,tri=None,info=None,bind=None):
    # G: {(tag, tên): (hàm, param?)}
    lo_=1
    ALL=union([(f,.001) for f,_ in G.values()]); VS=[];IS=[];n0=0
    lo,hi=v(-.95,-.03,-.75),v(1.15,2.18,.75)
    for (tag,nm),(f,par) in G.items():
        # tìm hộp bao thô rồi mới dựng lưới mịn
        c=[np.arange(lo[i],hi[i],.05) for i in range(3)]; g=np.stack(np.meshgrid(*c,indexing='ij'),-1); m=np.argwhere(f(g)<.05)
        a=lo+m.min(0)*.05-.06; b=lo+m.max(0)*.05+.06
        h=step*(.5 if tag=='ear' else .38 if tag=='leaf' else .55 if tag=='horn' else .7 if tag=='hoof' else 1)
        ax=[np.arange(a[i],b[i],h) for i in range(3)]; vol=np.empty([len(x) for x in ax],np.float32); Y,Z=np.meshgrid(ax[1],ax[2],indexing='ij')
        for i,x in enumerate(ax[0]): vol[i]=f(np.stack([np.full_like(Y,x),Y,Z],-1))
        P,F,_,_=marching_cubes(vol,0); P=P*h+a
        P,F=fs.simplify(P.astype('f'),F.astype('i4'),target_count=min(len(F),(tri or {}).get(tag,9000)),agg=4); P=P.astype(float)
        e=.004; N=np.stack([f(P+e*np.eye(3)[i])-f(P-e*np.eye(3)[i]) for i in range(3)],-1); N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
        if np.einsum('ij,ij->i',np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]),N[F[:,0]]).mean()<0: F=F[:,::-1]
        q=f(P,True)[1] if par else np.clip(.5*ALL(P+N*.05)/.05+.5*ALL(P+N*.15)/.15,0,1)
        R=np.zeros(len(P),dtype=[('p','<i2',3),('t','u1'),('a','u1'),('n','i1',3),('_','u1'),('b','u1',4),('w','u1',4)])
        R['p']=np.round(P*32767/2.2); R['t']=TAG[tag]; R['a']=q*255; R['n']=np.round(N*127); R['w'][:,0]=255
        if bind:
            W=bind(tag,nm,P); W/=np.maximum(W.sum(1,keepdims=True),1e-9); ix=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,ix,1); w/=w.sum(1,keepdims=True)
            w=np.floor(w*255).astype(int); w[:,0]+=255-w.sum(1); R['b']=ix; R['w']=w
        VS.append(R); IS.append(F+n0); n0+=len(P)
    V=np.concatenate(VS); I=np.vstack(IS); assert len(V)<65536,len(V)
    open(OUT+name+'.bin','wb').write(struct.pack('<4sII',b'GOAT',len(V),I.size)+V.tobytes()+I.astype('<u2').tobytes())
    skin=[f for (t,_),(f,_) in G.items() if t=='skin'][0]
    def hit(o,d):
        o=v(*o); d=un(d); s=.9
        for _ in range(200): s-=max(.0008,.6*float(skin(o+d*s)))
        # đi từ ngoài vào
        return o+d*s
    def ray(o,d):
        o=v(*o); d=un(d); S=np.linspace(1.,.05,2000); q=skin(o+S[:,None]*d); return o+d*S[np.argmax(q<0)]
    ph,th=np.radians(eye[0]),np.radians(eye[1]); c=ray(head,(np.cos(ph)*np.cos(th),np.sin(th),np.sin(ph)*np.cos(th)))
    n=un([skin(c+.03*np.eye(3)[i])-skin(c-.03*np.eye(3)[i]) for i in range(3)])
    ch=ray(head,(np.cos(ph+.36)*np.cos(th-.40),np.sin(th-.40),np.sin(ph+.36)*np.cos(th-.40)))
    no=ray((head[0],info['nose'],0),(1,0,0))
    J=dict(eye=c.round(4).tolist(),n=n.round(4).tolist(),cheek=ch.round(4).tolist(),nose=no.round(4).tolist()); print(name,len(V),len(I),J); return J
def fluffy(c,r,n,s,k=.03,keep=lambda p:True,seed=1):
    rng=np.random.default_rng(seed); c=v(*c); r=v(*r); q=c+fib(n)*r; P=[(ell(c,r),k)]
    for i,p in enumerate(q):
        if keep(p): P.append((ell(p,[s*rng.uniform(.86,1.14)]*3),k))
    return P
def legs(xf,xh,z,top,r0,r1,hy=.095,hr=.082):
    S=[];H=[]
    for s in(1,-1):
        for x in(xf,xh):
            back=x==xh; kn=(x+(-.012 if back else .012),top*.52+.02,z*s*.99)
            S+=[(ell((x+(.012 if back else 0),top+.02,z*s*.92),(r0*(1.45 if back else 1.18),r0*1.75,r0*1.08)),.07),(cone((x,top,z*s),kn,r0,r1*1.10),.05),(cone(kn,(x+.006,hy-.01,z*s),r1*1.10,r1*.96),.03)]
            H+=[(cone((x+.008,hy,z*s),(x+.024,.045,z*s),r1*1.02,hr),.02)]
    cut=lambda f:(lambda p:np.maximum(f(p),-p[...,1]))
    return S,cut(union(H))
def pair(fn): return [(fn(1),.001),(fn(-1),.001)]
def two(fn):
    a,b=fn(1),fn(-1)
    def f(p,param=False):
        if not param: return np.minimum(a(p),b(p))
        (x,s),(y,t)=a(p,True),b(p,True); return np.minimum(x,y),np.where(x<y,s,t)
    return f
def headparts(h,s=1.,mz=(.345,-.125),mr=(.135,.098,.135),R=(.385,.355,.385)):
    x,y,_=h
    P=[(ell(h,v(*R)*s),.1)]
    for q in(1,-1): P.append((ell((x+.11*s,y-.125*s,.165*q*s),v(.225,.195,.205)*s),.13))
    P.append((ell((x+mz[0]*s,y+mz[1]*s,0),v(*mr)*s),.11)); return P
CFG={}
def ghead(h,k=1.,sn=1.,puff=1.):
    """Đầu dê con: sọ gọn, mõm dài hộp nhô ra trước, má miệng phồng, cằm nhỏ"""
    q=lambda x,y,z=0:(h[0]+x*k,h[1]+y*k,z*k)
    P=[(ell(h,v(.285,.30,.310)*k),.1),(ell(q(.02,-.10),v(.27,.225,.275)*k),.10),
       (cone(q(.10,-.095),q(.36*sn,-.150),.185*k,.138*k),.08),
       (ell(q(.395*sn,-.150),v(.115,.105,.128)*k,-.25),.05)]
    for s in(1,-1):
        P+=[(ell(q(.335*sn,-.205,.072*s),v(.115,.082,.088)*k*puff),.06),(ell(q(.13,-.155,.17*s),v(.14,.12,.11)*k*puff),.09)]
    P+=[(ell(q(.335*sn,-.275),v(.085,.052,.075)*k),.05)]
    return P,q
def strands(L,k=.022): return [(curve(p,r),k) for p,r in L]
def cloven(xf,xh,z,top,r0,r1,hy=.10,hr=.050,wide=1.):
    S=[];H=[]
    for s in(1,-1):
        for x in(xf,xh):
            back=x==xh; kn=(x+(-.03 if back else .012),top*.50+.03,z*s)
            S+=[(ell((x+(.02 if back else 0),top+.02,z*s*.92),(r0*(1.5 if back else 1.15),r0*1.7,r0*1.08)),.07),(cone((x,top,z*s),kn,r0,r1*1.08),.05),(cone(kn,(x,hy-.005,z*s),r1*1.08,r1),.04)]
            for o in(-1,1): H.append((cone((x+.004,hy-.012,z*s+o*r1*.42),(x+.030,.036,z*s+o*hr*.62),r1*.74,hr),.006))
    f=union(H); return S,lambda p:np.maximum(f(p),-p[...,1])
def horns(k,rad,n=40):
    from scipy.interpolate import CubicSpline
    k=np.array(k,float); T=np.linspace(0,1,n); C=CubicSpline(np.linspace(0,1,len(k)),k)(T); R=np.interp(T,np.linspace(0,1,len(rad)),rad)
    def one(s):
        P=C*v(1,1,s); g=1+.055*np.cos(2*np.pi*7*T**.9)*(1-T)**.5; return tube(P,R*g)
    return two(one)
def tail(b,k=1.,z=.03):
    b=v(*b); L=[]
    for dz,dy,dx in((0,.25,-.13),(z,.19,-.17),(-z,.20,-.16),(0,.13,-.185)): L.append(([b,b+v(-.085,.055,dz*.5)*k,b+v(dx*.95,dy*.62,dz)*k,b+v(dx*.90,dy,dz*1.2)*k],[.040*k,.058*k,.040*k,.004]))
    return strands(L,.02)
def suong():
    # dáng mảnh: chân cao, tai cụp dài, sừng cong vút, yếm lông
    h=(.24,1.24,0); S,H=cloven(.13,-.27,.108,.52,.080,.052,hr=.045); P,q=ghead(h,.98,1.02)
    skin=P+[(cone((.09,.70,0),(.17,1.05,0),.155,.135),.10),(ell((-.07,.62,0),(.315,.180,.172),.05),.09),(ell((.09,.645,0),(.17,.195,.165)),.08),(ell((-.27,.625,0),(.15,.17,.155)),.08)]+S
    hair=strands([([q(.0,.27,z*.5),q(.10,.345,z),q(.20,.335,z*1.3),q(.275,.255,z*1.5)],[.045,.055,.036,.004]) for z in(-.055,.01,.07)]+[([q(-.02,.27,0),q(.0,.37,.0),q(.06,.44,.02)],[.05,.04,.004])])
    beard=strands([([q(.335,-.27,0),q(.345,-.37,0),q(.315,-.47,0),q(.245,-.555,0)],[.050,.056,.036,.003])]+[([q(.33,-.27,z*.5),q(.325,-.35,z),q(.285,-.43,z*1.15),q(.215,-.485,z*1.1)],[.045,.046,.028,.003]) for z in(-.052,.052)]+[([q(.29,-.27,z*.6),q(.27,-.34,z),q(.225,-.405,z*1.1)],[.045,.036,.003]) for z in(-.07,.07)],.012)
    chest=[]
    for z,y0,L in((0,.93,.30),(-.05,.93,.255),(.05,.93,.255),(-.098,.92,.19),(.098,.92,.19),(-.135,.90,.125),(.135,.90,.125)):
        x=lambda y:.205+.055*np.sin(np.pi*np.clip((.98-y)/.5,0,1))-1.7*z*z
        chest+=[([(x(y0)-.045,y0,z*.55),(x(y0-L*.35)+.012,y0-L*.35,z*.95),(x(y0-L*.72)+.028,y0-L*.72,z),(x(y0-L)+.030,y0-L,z*.96)],[.045,.052,.032,.003])]
    chest=strands(chest,.012)
    horn=horns([q(.015,.235,.125),q(-.01,.37,.155),q(-.095,.475,.185),q(-.215,.515,.21),q(-.315,.47,.225)],[.066,.060,.048,.032,.008])
    ear=two(lambda s:leaf(q(-.055,.085,.255*s),(-.16,-.62,.78*s),(.92,.10,.38*s),.43,.098,.022,-.10,.85))
    G={('skin',0):(union(skin),0),('wool',0):(union(hair),0),('wool',1):(union(beard),0),('wool',2):(union(chest),0),('wool',3):(union(tail((-.40,.70,0))),0),('horn',0):(horn,1),('ear',0):(ear,1),('hoof',0):(H,0)}
    r=dict(hip=.62,nk=[(.09,.76,0),(.13,.92,0),(.16,1.06,0)],tl=(-.39,.69,0),ear=.24,xf=.13,xh=-.275,z=.108,r=.080,top=.52,lv=[.39,.245,.105],neck=[(.74,.90),(.86,1.0),(.965,1.10)])
    RIGS['suong']=dict(joints=rig_chibi(r,h,1),mouth=[h[0]+.47,h[1]-.215,0])
    CFG['suong']=build('suong',G,h,(37,9),tri=dict(skin=20000,wool=5000,horn=16000,hoof=6000),info=dict(nose=h[1]-.118),bind=bind_chibi(r))
def bong():
    # tròn lẳn: chân ngắn, tai cụp ngang, sừng mập, nơ và lá Govita
    h=(.23,1.165,0); S,H=cloven(.15,-.26,.150,.40,.105,.072,hr=.060); P,q=ghead(h,1.12,.92,1.08)
    skin=P+[(cone((.03,.64,0),(.14,1.02,0),.225,.185),.10),(ell((-.07,.545,0),(.375,.285,.290)),.09)]+S
    hair=strands([([q(-.01,.27,z*.5),q(.09,.33,z),q(.18,.315,z*1.3),q(.245,.25,z*1.5)],[.042,.050,.034,.004]) for z in(-.05,.015,.07)],.022)
    beard=strands([([q(.305,-.27,0),q(.315,-.34,0),q(.285,-.41,0),q(.23,-.46,0)],[.046,.050,.030,.003])]+[([q(.30,-.27,z*.5),q(.295,-.33,z),q(.26,-.385,z*1.15),q(.205,-.42,z*1.1)],[.042,.042,.025,.003]) for z in(-.05,.05)],.012)
    horn=horns([q(.02,.235,.135),q(.01,.335,.160),q(-.045,.42,.19),q(-.135,.455,.215),q(-.205,.43,.23)],[.072,.066,.055,.038,.012])
    ear=two(lambda s:leaf(q(-.04,.10,.255*s),(-.14,-.30,.92*s),(.90,.25,.30*s),.40,.098,.026,-.12,.8))
    # vòng cổ nghiêng, nơ hai cánh, mặt lá
    A=np.linspace(0,2*np.pi,48); nk=tube(np.array([(.085+.262*np.cos(t),.800-.095*np.cos(t),.255*np.sin(t)) for t in A]),np.full(48,.030)); c=v(.372,.690,0)
    bow=[(nk,.01),(ell(c,(.045,.045,.045)),.01)]
    for s in(1,-1):
        bow+=[(ell(c+v(-.006,.022,.100*s),(.040,.066,.088)),.015),(ell(c+v(-.020,.032,.150*s),(.034,.082,.050)),.03)]+[(curve([c,c+v(-.012,-.075,.065*s),c+v(-.030,-.150,.105*s)],[.022,.032,.028]),.01)]
    lf1=leaf(c+v(.042,-.030,0),(.06,-.75,-.36),(1,.12,0),.185,.054,.018,0,1.); lf2=leaf(c+v(.042,-.030,0),(.06,-.75,.36),(1,.12,0),.185,.054,.018,0,1.)
    def lf(p,param=False):
        a,b=lf1(p),lf2(p)
        if not param: return np.minimum(a,b)
        return np.minimum(a,b),np.where(a<b,.35+.65*lf1(p,True)[1],.35+.65*lf2(p,True)[1])
    G={('skin',0):(union(skin),0),('wool',0):(union(hair),0),('wool',1):(union(beard),0),('wool',3):(union(tail((-.43,.66,0),.92)),0),('horn',0):(horn,1),('ear',0):(ear,1),('hoof',0):(H,0),('scarf',0):(union(bow),0),('leaf',0):(lf,1)}
    r=dict(hip=.56,nk=[(.05,.76,0),(.10,.87,0),(.13,.98,0)],tl=(-.42,.65,0),ear=.27,xf=.15,xh=-.27,z=.150,r=.105,top=.40,lv=[.30,.20,.10],neck=[(.72,.84),(.80,.93),(.87,1.01)])
    RIGS['bong']=dict(joints=rig_chibi(r,h,1),mouth=[h[0]+.495,h[1]-.238,0])
    CFG['bong']=build('bong',G,h,(37,9),tri=dict(skin=20000,wool=4000,horn=16000,hoof=6000,scarf=7000,leaf=6000),info=dict(nose=h[1]-.135),bind=bind_chibi(r))
if __name__=='__main__':
    names=sys.argv[1:] or ['suong','bong']
    try: CFG.update(json.load(open('src/goat3d/chibiMarks.json')))
    except Exception: pass
    for n in names: globals()[n]()
    json.dump(CFG,open('src/goat3d/chibiMarks.json','w')); json.dump(RIGS,open('src/goat3d/rigs.json','w'))
