import numpy as np, json, subprocess, sys
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR=44100; rng=np.random.default_rng(7); n_=lambda s:int(round(s*SR)); T=lambda d:np.arange(n_(d))/SR
def filt(x,kind,f,o=2): return sosfilt(butter(o,f,kind,fs=SR,output='sos'),x)
def lp(x,f,o=2): return filt(x,'low',f,o)
def hp(x,f,o=2): return filt(x,'high',f,o)
def bp(x,a,b,o=2): return filt(x,'band',[a,b],o)
env=lambda d,k:np.exp(-T(d)*k); noise=lambda d:rng.standard_normal(n_(d)); mid=lambda m:440*2**((m-69)/12)
def fadein(x,s=.003): k=min(len(x),n_(s)); x=x.copy(); x[:k]*=np.linspace(0,1,k); return x
def fadeout(x,s=.01): k=min(len(x),n_(s)); x=x.copy(); x[-k:]*=np.linspace(1,0,k); return x
def swp(f0,f1,d,k=8): t=T(d); f=f1+(f0-f1)*np.exp(-t*k); return np.sin(2*np.pi*np.cumsum(f)/SR)
def saw(f,d,ph=0): t=T(d); K=min(40,int(16000/f)); return sum(np.sin(2*np.pi*f*k*t+ph*k)/k for k in range(1,K+1))*.6
def st(x,pan=0): a=(pan+1)*np.pi/4; return np.stack([x*np.cos(a),x*np.sin(a)],1)*1.2
def sweepnoise(d,f0,f1,shape):  # band noise whose centre glides
    N=noise(d); out=np.zeros_like(N); K=14; t=np.linspace(0,1,len(N))
    for i in range(K):
        c=f0*(f1/f0)**(i/(K-1)); w=np.clip(1-np.abs(t*(K-1)-i),0,1); out+=bp(N,c*.75,min(c*1.35,20000))*w
    return out*shape(t)
ir=np.stack([lp(noise(1.7),6500)*np.exp(-T(1.7)*3.6),lp(noise(1.7),6500)*np.exp(-T(1.7)*3.6)],1); ir[:n_(.012)]=0; ir/=np.sqrt((ir**2).sum(0))
def rev(x): return np.stack([fftconvolve(x[:,c],ir[:,c])[:len(x)] for c in (0,1)],1)
# ---- sound effects ----
def bell(f,d=.9,k=5): t=T(d); return (np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*f*2.01*t)*np.exp(-t*4)+.25*np.sin(2*np.pi*f*3.98*t)*np.exp(-t*9))*np.exp(-t*k)
S={}
S['whoosh']=sweepnoise(.62,300,5200,lambda t:np.sin(np.pi*t**.8)**2)*1.5
S['swipe']=sweepnoise(.36,700,8500,lambda t:np.sin(np.pi*t**.7)**2)*1.5
S['swat']=np.r_[sweepnoise(.2,900,7000,lambda t:t**1.5*(1-t)**.4*2)*1.6][:n_(.2)]+0; S['swat']=np.r_[S['swat'],lp(noise(.16),2600)*env(.16,34)*1.5]
S['slam']=swp(210,38,.75,16)*env(.75,5.5)*1.5+np.pad(lp(noise(.3),2400)*env(.3,20)*1.3+bp(noise(.3),2500,7000)*env(.3,46)*.9,(0,n_(.75)-n_(.3)))+np.pad(sum(np.sin(2*np.pi*f*T(.6))*env(.6,9) for f in (311,467,742,1130))*.13,(0,n_(.75)-n_(.6)))
S['hit']=swp(150,41,1.1,12)*env(1.1,3.6)*1.5+np.pad(noise(.5)*env(.5,11)*.42,(0,n_(1.1)-n_(.5)))
S['thud']=swp(170,52,.34,20)*env(.34,11)*1.4+np.pad(lp(noise(.08),1800)*env(.08,45)*.9,(0,n_(.34)-n_(.08)))
S['cut']=swp(260,60,.26,26)*env(.26,15)*1.1+np.pad(hp(noise(.12),3000)*env(.12,38)*.9,(0,n_(.26)-n_(.12)))
S['buzz']=lp(np.sign(np.sin(2*np.pi*98*T(.42)))+np.sign(np.sin(2*np.pi*104*T(.42))),1700)*np.minimum(1,(.42-T(.42))*18)*.42
S['pop']=swp(300,980,.13,-9 if False else 18)*0+np.sin(2*np.pi*np.cumsum(np.linspace(260,1050,n_(.12)))/SR)[:n_(.12)].repeat(1) if False else np.sin(2*np.pi*np.cumsum(np.linspace(280,1000,n_(.13)))/SR)*env(.13,17)*1.2
S['boing']=np.sin(2*np.pi*np.cumsum(260+300*T(.45)/.45+46*np.sin(2*np.pi*19*T(.45)))/SR)*env(.45,6)*.9
S['click']=np.r_[bp(noise(.02),1800,6500)*env(.02,190),np.zeros(n_(.055)),bp(noise(.025),1200,5000)*env(.025,170)*.7]*3
S['tick']=np.sin(2*np.pi*2100*T(.05))*env(.05,95)*.8+bp(noise(.05),4000,9000)*env(.05,150)*.6
S['key']=bp(noise(.045),1400,5200)*env(.045,110)*2+np.sin(2*np.pi*420*T(.045))*env(.045,90)*.4
S['blip']=np.r_[np.sign(np.sin(2*np.pi*660*T(.07))),np.sign(np.sin(2*np.pi*495*T(.1)))]; S['blip']=lp(S['blip'],3800)*np.exp(-np.arange(len(S['blip']))/SR*9)*.5
S['ding']=np.r_[bell(1318,.11,3),bell(1975,1.0,5)]*.62
S['pin']=bell(1568,.4,13)*.6+np.pad(bp(noise(.02),2500,8000)*env(.02,200)*1.2,(0,n_(.4)-n_(.02)))
S['stamp']=swp(240,80,.2,30)*env(.2,20)*1.2+np.pad(bp(noise(.07),900,3800)*env(.07,55)*1.2,(0,n_(.2)-n_(.07)))
S['rise']=sum(saw(f*1.0,.9)*.18 for f in (110,)) if False else np.sin(2*np.pi*np.cumsum(np.geomspace(180,900,n_(.85)))/SR)*np.linspace(.15,1,n_(.85))*.4+sweepnoise(.85,400,6000,lambda t:t**2)*.5
S['riser']=np.sin(2*np.pi*np.cumsum(np.geomspace(90,1400,n_(1.2)))/SR)*np.linspace(0,1,n_(1.2))**2*.35+sweepnoise(1.2,250,9000,lambda t:t**2.2)*1.3
S['shuffle']=np.concatenate([bp(noise(.055),1500,8000)*np.hanning(n_(.055))*1.9 for _ in range(7)])
S['scan']=sum(np.sin(2*np.pi*f*T(1.05)+3*np.sin(2*np.pi*7*T(1.05))) for f in (520,781))*.17*np.hanning(n_(1.05))**.5+sweepnoise(1.05,1200,5200,lambda t:np.sin(np.pi*t))*.5
S['shutter']=np.r_[bp(noise(.035),1200,7000)*env(.035,85),np.zeros(n_(.03)),bp(noise(.05),700,4500)*env(.05,60)]*2.1
S['step']=lp(noise(.08),1500)*env(.08,55)*1.3; S['bounce']=swp(420,150,.17,26)*env(.17,19)*1.2
for i,m in enumerate((69,72,76,79,84)): S[f'pluck{i}']=bell(mid(m),.8,6)*.85
for i in range(5): S[f'chat{i}']=np.concatenate([np.sin(2*np.pi*np.cumsum(np.linspace(f,f*1.25,n_(.05)))/SR)*np.hanning(n_(.05)) for f in rng.choice([330,392,440,523,587,659],3)])*.8
# ---- music: four chords, two seconds each ----
CH=[(41,(65,69,72,76)),(43,(67,71,74,78 if False else 76)),(45,(64,69,72,76)),(48,(64,67,71,74))]  # F, G, Am, C with colour notes
KICK=swp(165,46,.36,24)*env(.36,8.5)*1.35+np.pad(hp(noise(.012),2000)*.35,(0,n_(.36)-n_(.012)))
CLAP=sum(np.pad(bp(noise(.2),900,5200)*env(.2,26),(n_(k*.011),n_(.05)-n_(k*.011))) for k in range(3))*.62
HAT=hp(noise(.06),7800)*env(.06,70)*.34; OHAT=hp(noise(.2),7000)*env(.2,17)*.3
def music(d,plan,shift=0,lead='bell'):
    N=n_(d+2.5); drums=np.zeros((N,2)); bass=np.zeros((N,2)); keys=np.zeros((N,2)); wet=np.zeros((N,2)); duck=np.ones(N)
    def put(bus,x,t,g=1,pan=0):
        i=n_(t); y=st(x,pan)*g; e=min(N,i+len(y)); 
        if i<N: bus[i:e]+=y[:e-i]
    beats=int(d*2)
    for b in range(beats):
        t=b*.5; k=plan(t); r,ch=CH[(int(t//2)+shift)%4]
        if 'k' in k: put(drums,KICK,t,.95); i=n_(t); L=n_(.26); duck[i:i+L]=np.minimum(duck[i:i+L],.32+.68*np.linspace(0,1,L)**1.3)
        if 'c' in k and b%2==1: put(drums,CLAP,t,.72); put(wet,CLAP,t,.12)
        if 'h' in k:
            for q in range(4): put(drums,OHAT if q==2 else HAT,t+q*.125,(.9 if q==2 else .55+.25*(q==0)),.25 if q%2 else -.2)
        if 'r' in k:
            for q in range(4 if t%2<1 else 8): put(drums,bp(noise(.07),700,6000)*env(.07,40),t+q*(.125 if t%2<1 else .0625),.3+.05*q)
        if 'b' in k:
            for q,(o,g) in enumerate([(0,1),(None,0),(12,.75),(0,.8)]):
                if o is None: continue
                f=mid(r+o-(0 if r>42 else 0)); x=lp(saw(f,.13),950,2)*env(.13,7)+np.sin(2*np.pi*f*T(.13))*.55; put(bass,fadeout(fadein(x),.02),t+q*.125,g*.5)
        if 's' in k:  # off-beat stabs
            for o in (.25,):
                x=sum(saw(mid(m)*(1+dt),.2,i) for i,m in enumerate(ch) for dt in (-.004,.004)); x=lp(x,2600)*env(.2,13); put(keys,fadein(x),t+o,.085,-.3); put(wet,x,t+o,.05,.4)
        if 'l' in k:
            seq=[0,2,1,3,2,0,3,1]
            for q in range(4):
                m=ch[seq[(b*4+q)%8]]+12; x=bell(mid(m),.5,9) if lead=='bell' else (lp(np.sign(np.sin(2*np.pi*mid(m)*T(.2))),3200)*env(.2,15)*.55 if lead=='chip' else (np.sin(2*np.pi*mid(m)*T(.45)+2.2*np.sin(2*np.pi*mid(m)*2*T(.45))*env(.45,12))*env(.45,9)))
                put(keys,x,t+q*.125,.14*(1 if q%2==0 else .7),.5*(-1)**q); put(wet,x,t+q*.125,.07)
        if 'p' in k and b%4==0:
            x=sum(saw(mid(m)*(1+dt),2.1,i*1.7+dt*90) for i,m in enumerate(ch) for dt in (-.005,0,.006)); x=lp(x,1100); w=np.minimum(1,np.minimum(T(2.1)/.25,(2.1-T(2.1))/.25)); put(keys,x*w,t,.034,-.4); put(keys,np.roll(x,310)*w,t,.034,.4); put(wet,x*w,t,.02)
    return drums*.62+(bass*.62+keys*1.7)*duck[:,None],wet
def render(name,d,plan,shift,lead,mus=.74):
    cues=json.load(open(f'out/cues_{name}.json'))['cues']; dry,wet=music(d,plan,shift,lead); fx=np.zeros_like(dry); N=len(fx)
    G=dict(slam=.72,hit=.7,thud=.5,cut=.5,whoosh=.34,swipe=.34,riser=.42,rise=.42,buzz=.42,ding=.42,pop=.5,tick=.3,key=.3,chat0=.3,chat1=.3,chat2=.3,chat3=.3,chat4=.3,stamp=.45,click=.55)
    for i,(t,n,v) in enumerate(cues):
        x=st(fadeout(S[n],.006),((i*37)%100/100-.5)*(.7 if n[:4] in('tick','key','chat','pin') else .25))*v*G.get(n,.42); a=n_(t); e=min(N,a+len(x)); fx[a:e]+=x[:e-a]
        if n in('slam','hit','ding','pluck0','pluck1','pluck2','pluck3','pluck4','thud','pin','whoosh'): wet[a:e]+=x[:e-a]*.3
        if n in('slam','hit'):  # let the big moments breathe
            L=n_(.3); dry[a:a+L]*=np.linspace(.45,1,min(L,max(0,N-a)))[:,None]
    m=dry*mus+fx+rev(wet)*.8; m=np.stack([hp(m[:,c],36) for c in(0,1)],1); m=m-.42*np.stack([lp(m[:,c],130) for c in(0,1)],1)+.62*np.stack([hp(m[:,c],700,1) for c in(0,1)],1); m=m/np.abs(m).max()*1.55; m=np.tanh(m)*.93
    end=n_(d if name!='film' else d); m=m[:end]; k=n_(.05 if name!='film' else 1.2); m[-k:]*=np.linspace(1,0,k)[:,None]; wavfile.write(f'aud/{name}.wav',SR,(m*32000).astype(np.int16))
D=json.load(open('out/cues_film.json'))['dur']; E=D-6
def fp(t):
    if t<4: return 'p'
    if t<9.5: return 'kchbsl'
    if t<10: return 'r'
    if t<12: return 'h'
    if t<14: return 'kbp'
    if t<16: return 'kchbs'
    if t<E: return 'kchbsl' if (t//2)%4!=3 or t%2<1.5 else 'kbr'
    if t<E+1.5: return 'r'
    if t<E+5: return 'kchbslp'
    return 'p'
render('film',D,fp,0,'bell')
for i,(n,l,pl) in enumerate([('support-agent','fm',lambda t:'kbs' if t<4 else 'kchbsl'),('research-orchestrator','bell',lambda t:'khbl' if t<4 else 'kchbsl'),('portal-rpa','chip',lambda t:'khbl' if t<4 else 'kchbsl'),('grounded-qa','bell',lambda t:'hbs' if t<4 else 'kchbsl'),('DocExtract','fm',lambda t:'khbs' if t<4 else 'kchbsl'),('animgen','chip',lambda t:'hlp' if t<4 else 'kchbsl')]): render(n,8,pl,i%4,l)
