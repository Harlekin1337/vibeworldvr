import numpy as np,sys
from PIL import Image
pre,N,ziel=sys.argv[1],int(sys.argv[2]),sys.argv[3];r=np.random.default_rng(1)
for f in sys.argv[4]:
    a=np.fromfile(f'{pre}-{f}.f32','<f4').reshape(N,N,4);j=N if f=='2' else int(np.ceil(N*.56/128)*128) if a[int(N*.9)].max()==0 else N
    if j<N: a[j:]=a[j-1]
    h=N//2;t=a[...,3].reshape(h,2,h,2).mean((1,3));b=np.zeros((N+h,N,3),'f4');b[:N]=np.sqrt(np.clip(a[...,:3]/1.6,0,1));b[N:,:h]=t[...,None];b[N:,h:]=t[:,::-1,None]
    b=np.clip(b*255+r.random(b.shape)-.5+.5,0,255).astype('u1');Image.fromarray(b).save(f'{ziel}/nebel-{f}.webp',quality=int(sys.argv[5]) if len(sys.argv)>5 else 88,method=4)
