import numpy as np, json, struct
from skimage import measure
import fast_simplification as fs
def grid(lo,hi,h):
    ax=[np.arange(a,b,h,dtype=np.float32) for a,b in zip(lo,hi)]; return np.meshgrid(*ax,indexing='ij')
smin=lambda a,b,k:(lambda h: b*(1-h)+a*h-k*h*(1-h))(np.clip(.5+.5*(b-a)/k,0,1))
smax=lambda a,b,k:-smin(-a,-b,k)
def ell(p,c,r):
    q=[(p[i]-c[i])/r[i] for i in range(3)]; k0=np.sqrt(sum(v*v for v in q)); k1=np.sqrt(sum((q[i]/r[i])**2 for i in range(3)))+1e-9; return k0*(k0-1)/k1
def cap(p,a,b,ra,rb=None):
    rb=ra if rb is None else rb; a,b=np.array(a),np.array(b); d=b-a; t=np.clip(sum((p[i]-a[i])*d[i] for i in range(3))/(d@d),0,1); return np.sqrt(sum((p[i]-a[i]-t*d[i])**2 for i in range(3)))-(ra+(rb-ra)*t)
def curve(p,pts,rs,k=.012):
    o=None
    for i in range(len(pts)-1):
        c=cap(p,pts[i],pts[i+1],rs[i],rs[i+1]); o=c if o is None else np.minimum(o,c)
    return o
def step(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def head(p):
    X,Y,Z=p; A=(np.abs(X),Y,Z)
    d=ell(p,(0,.075,-.025),(.292,.3,.31)); d=smin(d,ell(p,(0,-.13,.045),(.222,.205,.222)),.13)
    d=smin(d,ell(A,(.135,-.05,.165),(.105,.095,.1)),.08)           # cheeks
    d=smin(d,ell(p,(0,-.25,.165),(.095,.06,.075)),.06)               # chin
    d=smin(d,ell(A,(.1,.125,.232),(.085,.028,.05)),.05)              # brow
    d=smax(d,-ell(A,(.113,.05,.315),(.062,.046,.05)),.035)          # sockets
    n=cap(p,(0,.07,.272),(0,-.045,.322),.021,.036); n=smin(n,ell(A,(.032,-.055,.297),(.028,.024,.03)),.022); d=smin(d,n,.03)
    m=curve(p,[(-.088,-.128,.236),(-.05,-.152,.276),(0,-.163,.293),(.05,-.152,.276),(.088,-.128,.236)],[.007,.011,.013,.011,.007]); d=smax(d,-m,.012)
    d=smin(d,ell(p,(0,-.178,.272),(.05,.012,.022)),.018)
    return d
def ears(p):
    X,Y,Z=p; A=(np.abs(X)-.0,Y,Z); e=ell(A,(.298,.0,-.035),(.034,.078,.056)); return smax(e,-ell(A,(.335,.008,-.012),(.022,.046,.03)),.018)
def skin(p): return smin(head(p),ears(p),.022)
def beard(p):
    X,Y,Z=p; a=np.abs(np.arctan2(X,Z)); s=head(p)
    top=np.interp(a,[0,.22,.42,.62,.9,1.15,1.45,1.6],[-.205,-.205,-.19,-.155,-.1,-.05,.06,.09])   # cheek line
    strand=.0035*np.sin(a*46+Y*30)*step(.0,.4,a+.2)
    r=smax(Y-top,(a-1.47)*.3,.02); r=smax(r,-.3+(-Y)*1.0-.05,.02)
    d=smax(s-.0165-strand,r,.022)
    m=curve((np.abs(X),Y,Z),[(0.008,-.104,.306),(.04,-.106,.3),(.08,-.112,.27),(.112,-.122,.236),(.122,-.165,.218),(.118,-.205,.205)],[.014,.0215,.019,.0135,.014,.018])
    d=smin(d,m,.02); d=smin(d,ell(p,(0,-.2,.276),(.024,.022,.02)),.02)
    return d
def hair(p):
    X,Y,Z=p; a=np.arctan2(X,Z); A=np.abs(a); s=head(p)
    line=np.interp(A,[0,.5,.85,1.05,1.3,1.55,1.75,2.1,3.2],[.232,.236,.2,.1,.075,-.02,.04,-.14,-.2])
    side=smax(s-.024,line-Y,.02)
    # flow: locks start at the front left and sweep up, back and across
    u=X*.80+Z*.42+.55*(Y-.3)*(Y-.3); w=.5+.5*np.sin(u*62+2.2*np.sin(Z*7+X*3)); g=-.0165*(1-w)**1.6+.004*np.sin(u*150+Z*9)
    t=ell(p,(.0,.285,-.03),(.275,.125,.27)); t=smin(t,ell(p,(.015,.335,.11),(.225,.092,.165)),.07)
    t=smin(t,ell(p,(.09,.372,.165),(.15,.075,.11)),.05); t=smin(t,ell(p,(0,.17,-.2),(.255,.2,.15)),.08)
    t=smax(t-g,(.215-.0*X)-Y+.35*np.maximum(0,-Z-.05)*-1.6,.04)
    d=smin(side,t,.035); sb=cap((np.abs(X),Y,Z),(.283,.12,.04),(.279,-.02,.035),.017,.013); return smin(d,sb,.02)
def jacket_base(p,o=0):
    X,Y,Z=p; w=np.interp(Y,[-.12,0,.2,.42,.55,.64,.72],[.265,.272,.27,.3,.305,.25,.13]); dz=np.interp(Y,[-.12,.2,.45,.6,.72],[.205,.2,.215,.17,.115])
    q=np.sqrt((X/(w+o))**2+(Z/(dz+o))**2)+1e-6; d=(q-1)*np.minimum(w,dz)*.95; return smax(smax(d,Y-.69-o,.07),-.1-o-Y,.035)
def jacket(p):
    X,Y,Z=p; d=jacket_base(p); inn=jacket_base(p,-.034)
    op=np.abs(X)-np.interp(Y,[-.12,.1,.45,.62,.75],[.085,.068,.072,.105,.15]); op=smax(op,-Z,.02); d=smax(d,-inn,.012); d=smax(d,-op,.022)
    lap=curve((np.abs(X),Y,Z),[(.088,-.085,.196),(.075,.12,.203),(.078,.42,.215),(.108,.6,.165)],[.014,.015,.017,.019]); d=smin(d,lap,.014)
    fold=.0045*np.sin(Y*34+np.abs(X)*20)*step(.3,.05,Y)*step(.1,.24,np.abs(X)); d=d+fold
    c=curve((np.abs(X),Y,Z),[(0,.735,-.105),(.09,.73,-.075),(.135,.705,.01),(.115,.655,.12),(.085,.6,.178)],[.03,.031,.034,.036,.026]); d=smin(d,c,.014)
    pk=smax(ell(p,(.17,.36,.19),(.062,.062,.05)),-1*(ell(p,(.17,.36,.19),(.05,.05,.0499))),.004)
    return d
def tee(p):
    X,Y,Z=p; d=jacket_base(p,-.03); neck=np.sqrt(X*X+(Z-.02)**2)-.098; d=smax(d,-smax(neck,.655-Y,.02),.02); r=np.sqrt((np.sqrt(X*X+(Z-.015)**2)-.103)**2+(Y-.668+.25*(Z))**2)-.013; return smin(d,r,.012)
def hand(p):  # right hand, fingers down, palm facing -z, thumb to -x
    d=ell(p,(0,-.045,0),(.058,.07,.033)); d=smin(d,cap(p,(0,.05,0),(0,-.01,0),.043,.04),.03)
    for i,(x,l) in enumerate([(-.041,.082),(-.014,.095),(.0145,.088),(.041,.068)]):
        f=curve(p,[(x*.85,-.085,0),(x*1.12,-.085-l*.55,-.004),(x*1.2,-.085-l,-.017)],[.0205,.0195,.0165]); d=smin(d,f,.009)
    t=curve(p,[(-.03,-.02,-.006),(-.072,-.052,-.018),(-.088,-.094,-.026)],[.027,.023,.0185]); return smin(d,t,.016)
parts={ 'skin':(skin,(-.38,-.4,-.4),(.38,.45,.42),.0062,7000),'beard':(beard,(-.36,-.42,-.1),(.36,.16,.4),.0052,5200),'hair':(hair,(-.38,-.3,-.42),(.38,.52,.42),.0056,11000),
 'jacket':(jacket,(-.42,-.2,-.32),(.42,.86,.32),.0074,6500),'tee':(tee,(-.36,-.2,-.3),(.36,.8,.3),.009,2200),'hand':(hand,(-.14,-.24,-.09),(.1,.12,.09),.0042,2400)}
blob=b''; meta={}
for n,(f,lo,hi,h,tri) in parts.items():
    p=grid(lo,hi,h); v,t,_,_=measure.marching_cubes(f(p),0,spacing=(h,)*3); v+=np.array(lo)
    # keep the biggest piece only
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    c=connected_components(coo_matrix((np.ones(len(t)*2),(np.r_[t[:,0],t[:,1]],np.r_[t[:,1],t[:,2]])),shape=(len(v),)*2))[1]; big=np.bincount(c).argmax()
    t=t[c[t[:,0]]==big]; v,t=fs.simplify(v.astype(np.float32),t.astype(np.int32),target_reduction=max(0,1-tri/len(t)))
    a,b,c3=v[t[:,0]],v[t[:,1]],v[t[:,2]]
    if (np.einsum('ij,ij->i',a,np.cross(b,c3))).sum()<0: t=t[:,::-1]
    u,inv=np.unique(t,return_inverse=True); v=v[u]; t=inv.reshape(-1,3)
    e=.0035; P=lambda o:[(v[:,k]+o[k]).astype(np.float64) for k in range(3)]; N=np.stack([f(P((e*(k==0),e*(k==1),e*(k==2))))-f(P((-e*(k==0),-e*(k==1),-e*(k==2)))) for k in range(3)],1); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    mx=float(np.abs(v).max()); q=np.round(v/mx*32767).astype('<i2').tobytes(); i=t.astype('<u2').tobytes()
    if len(q)%4: q+=b'\0'*(4-len(q)%4)
    if len(i)%4: i+=b'\0'*(4-len(i)%4)
    nb=np.c_[np.round(N*127),np.zeros(len(N))].astype('i1').tobytes()
    meta[n]=[len(blob),len(v),len(blob)+len(q),len(t)*3,mx,len(blob)+len(q)+len(i)]; blob+=q+i+nb; print(n,len(v),len(t))
open('src/figure.bin','wb').write(blob); json.dump(meta,open('src/figure.json','w')); print(len(blob))
