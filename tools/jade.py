"""Nặn lại jade bám nét tranh gốc: mọi điểm mốc đo trên tranh (toạ độ ảnh rộng 713), gán chiều sâu rồi giải ngược ra 3D."""
import numpy as np, struct
from chibi import *
from scipy.interpolate import CubicSpline
S,PX,PY,YB,EYE,D=540.,510.,540.,1.20,.80,6.5
c_,s_=np.cos(.52),np.sin(.52)
def proj(p):
    x,y,z=p[...,0],p[...,1],np.abs(p[...,2]); X=-c_*x+s_*z; Z=s_*x+c_*z; k=D/(D-Z)
    return np.stack([PX+S*X*k, PY-S*(EYE+(y-EYE)*k-YB)],-1)
def un3(px,py,z=0.):
    x=.5
    for _ in range(30):
        Z=s_*x+c_*z; k=D/(D-Z); x=(s_*z-(px-PX)/S/k)/c_
    return (x,EYE+((PY-py)/S+YB-EYE)/k,z)
def cap(a,b,r,R,sc=(1,1,1)):
    s=v(*sc); f=cone(v(*a)/s,v(*b)/s,r,R); m=min(sc); return lambda p:f(p/s)*m
def m(px,py,r,z=0): return (*un3(px,py,z),r/S)
def chain(K,k,sc=(1,1,1)): return [(cap(a[:3],b[:3],a[3],b[3],sc),k) for a,b in zip(K,K[1:])]
skin=[(ell((-.05,.930,0),(.610,.292,.252)),.05),(ell((-.385,.985,0),(.310,.262,.240)),.09),(ell((.26,.955,0),(.315,.335,.242)),.10)]
# ngực ưỡn và cổ theo tranh
skin+=chain([m(352,650,128),m(338,560,100),m(300,470,80),m(262,405,66)],.10,(1,1,.88))
skin+=[(ell(un3(300,690),(.20,.20,.17)),.12)]
# đầu: trán, má, sống mũi, mõm
skin+=[(ell(un3(232,362),(.122,.130,.116)),.06),(ell(un3(243,432),(.108,.138,.116),.35),.05)]
skin+=chain([m(203,392,60),m(155,480,43),m(128,543,33)],.05,(1,1,.95))
skin+=chain([m(236,462,58),m(182,520,40),m(146,565,25)],.05,(1,1,.95))
skin+=[(ell(un3(118,556),(.050,.055,.056),-.5),.03)]
for s in(1,-1): skin+=[(ell((*un3(202,392,.095)[:2],.095*s),(.050,.030,.020),-.5),.05)]
skin+=chain([(-.602,1.109,0,.057),(-.71,1.18,0,.063),(-.758,1.315,0,.015)],.027)
H=[]
for s in(1,-1):
    leg=lambda x,y,z,r:(x,y,z*s,r)
    skin+=[(ell((.33,.915,.140*s),(.172,.275,.132)),.07)]+chain([leg(.350,.870,.130,.138),leg(.338,.660,.143,.100),leg(.372,.430,.141,.060),leg(.382,.365,.141,.064),leg(.366,.180,.141,.043),leg(.370,.112,.141,.055),leg(.392,.068,.141,.052)],.022,(1.05,1,.94))
    skin+=[(ell((-.445,.865,.140*s),(.215,.290,.146)),.07)]+chain([leg(-.462,.890,.140,.160),leg(-.360,.665,.146,.140),leg(-.508,.455,.146,.073),leg(-.550,.398,.146,.063),leg(-.500,.185,.146,.045),leg(-.497,.116,.146,.056),leg(-.470,.068,.146,.057)],.028,(1.05,1,.90))
    for cx in(.372,-.493):
        for zo in(-.031,.031):
            z=(.145+zo)*s; H.append((cap((cx+.004,.098,z),(cx+.045,.020,z),.040,.050,(1.28,1,.74)),.004))
hoof=union(H); hoofc=lambda p:np.maximum(hoof(p),-p[...,1])
# sừng: tâm ống + bán kính đo từ tranh
Hn=np.array([(262,292,60,0.085),(284,238,65,0.135),(334,191,67,0.19),(402,158,65,0.235),(470,149,65,0.27),(540,173,61,0.295),(592,226,57,0.315),(619,295,50,0.335),(607,365,46,0.35),(572,409,38,0.36),(528,424,29,0.365),(484,408,28,0.365),(460,368,23,0.365),(461,330,19,0.36),(480,304,11,0.355),(505,290,2,0.35)],float)
t=np.r_[0,np.cumsum(np.hypot(*np.diff(Hn[:,:2],axis=0).T))]; t/=t[-1]; T=np.linspace(0,1,90); K=CubicSpline(t,Hn)(T)
def horn(s):
    P=np.array([un3(a,b,z) for a,b,r,z in K]); P[:,2]*=s; return tube(P,np.maximum(K[:,2]/S*.985,.002))
def near(px,py,z,s): x,y,_=un3(px,py,z); return v(x,y,z*s)
def ear(s):
    a=near(300,350,.115,s); b=near(424,272,.30,s); d=b-a; L=np.linalg.norm(d); return leaf(a,d,(.45,-.25,.85*s),L,.062,.018,.05,.9)
G={('skin',0):(union(skin),0),('horn',0):(two(horn),1),('ear',0):(two(ear),1),('hoof',0):(hoofc,0)}
def bind(tag,nm,P):
    x,y,z=P.T; W=np.zeros((len(P),26))
    if tag=='horn': W[:,IX['head']]=1; return W
    if tag=='ear':
        for s,m in side(P): W[:,IX['ear'+s]]+=m
        return W
    if tag=='hoof':
        for s,m in side(P):
            for k,m2 in(('f',x>0),('h',x<=0)): W[:,IX[k+'4'+s]]+=m*m2
        return W
    W[:,IX['chest']]=1; lay(W,'hips',sm(.26,-.32,x)); u=.75*(x-.47)+.66*(y-1.25)
    lay(W,'neck',sm(-.25,-.08,u)*sm(-.05,.15,x)); lay(W,'neck2',sm(-.11,.0,u)*sm(.0,.2,x)); lay(W,'head',sm(-.02,.065,u))
    lay(W,'tail',sm(-.59,-.70,x)*sm(1.03,1.16,y))
    for s,g in(('L',1),('R',-1)):
        for k,sg in(('f',1),('h',-1)):
            q=sm(1.061,.68,y)*sm(.035,.11,g*z)*sm(.09,.27,x*sg)*(1-(sm(.44,.60,x)*sm(.60,.80,y) if k=='f' else sm(-.30,-.12,x)*0)); lay(W,k+'1'+s,q)
            for j,(a,b) in enumerate([(.747,.552),(.464,.318),(.143,.066)]): lay(W,k+str(j+2)+s,q*sm(a,b,y))
    return W
J={'root':(0,.95,0),'hips':(-.18,1,0),'chest':(.05,1,0),'neck':(.34,1.08,0),'neck2':(.45,1.25,0),'head':(.53,1.40,0),'jaw':(.70,1.28,0),'tail':(-.63,1.1,0)}
for s,g in(('L',1),('R',-1)):
    e=near(300,350,.115,g); J['ear'+s]=tuple(e)
    for n,p in dict(f1=(.36,.98,.12),f2=(.33,.66,.125),f3=(.375,.37,.12),f4=(.375,.105,.12),h1=(-.42,.95,.11),h2=(-.31,.64,.13),h3=(-.545,.4,.12),h4=(-.49,.105,.12)).items(): J[n+s]=(p[0],p[1],p[2]*g)
if __name__=='__main__':
    import json
    TAG.update(skin=0,horn=35,ear=65,hoof=90)
    build('jade',G,(.5,1.4,0),(30,0),step=.0105,tri=dict(skin=26000,horn=12000,ear=5000,hoof=6000),info=dict(nose=1.2),bind=bind)
    R=json.load(open('src/goat3d/rigs.json')); mo=un3(126,582); print('mouth',mo)
    R['jade']=dict(joints=[[round(float(c),4) for c in J[n]] for n in NAMES],mouth=[round(float(c),4) for c in mo])
    json.dump(R,open('src/goat3d/rigs.json','w'))
