"""python lote.py pasta nx nz pxm spp [i,j ...]: um processo por pedaço"""
import sys,subprocess,os
d,nx,nz,pm,spp=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4],sys.argv[5];os.makedirs(d,exist_ok=True)
X0,Z0,W,Hh=-153,-78,306,156
so=set(sys.argv[6:])
for j in range(nz):
    for i in range(nx):
        f=f'{d}/{i}_{j}.png'
        if (so and f'{i},{j}' not in so) or (not so and os.path.exists(f)):continue
        a=[X0+W*i/nx,Z0+Hh*j/nz,X0+W*(i+1)/nx,Z0+Hh*(j+1)/nz]
        r=subprocess.run(['.venv/bin/python','patio.py',f,*map(str,a),pm,spp],capture_output=True,text=True);print(f,os.path.exists(f),r.stderr.strip()[-200:].replace('\n',' '),flush=True)
