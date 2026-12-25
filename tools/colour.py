# Colour of every picture of a climb: a place that turns to paper in the middle (after the page was closed and opened) shows as a fall.
import sys, glob, os, re, cv2, numpy as np
d=sys.argv[1]; last=None; per={}
for f in sorted(glob.glob(d+'/*.png')):
    b=os.path.basename(f); m=re.match(r'\d+-([a-z0-9]+)_',b)
    if not m: continue
    im=cv2.resize(cv2.imread(f),(160,90),interpolation=cv2.INTER_AREA)[12:78]
    hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV); c=(hsv[...,1].astype(int)*hsv[...,2]//255); per.setdefault(m[1],[]).append((b,float((c>45).mean())))
for p,l in per.items():
    v=[x for _,x in l]; k=[(v[i]-v[i+1],l[i+1][0],v[i],v[i+1]) for i in range(len(v)-1)]
    k=sorted([x for x in k if x[0]>0.18],reverse=True)[:3]
    print(f"{p:9s} n={len(v):3d} mean first half {np.mean(v[:len(v)//2]):.2f} second {np.mean(v[len(v)//2:]):.2f}", '  falls:', '; '.join(f'{b[:28]} {a:.2f}->{z:.2f}' for _,b,a,z in k))
