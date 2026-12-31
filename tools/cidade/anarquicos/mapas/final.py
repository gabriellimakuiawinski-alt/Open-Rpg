"""render final em pedaços: fim/<nivel>_<n>.png + fim/plano.json (metros). Pode parar e continuar."""
import json,os,subprocess,sys,time
P={}
def g(n,x0,z0,x1,z1,nx,nz,pm):
    for j in range(nz):
        for i in range(nx):P.setdefault(n,[]).append([x0+(x1-x0)*i/nx,z0+(z1-z0)*j/nz,x0+(x1-x0)*(i+1)/nx,z0+(z1-z0)*(j+1)/nz,pm])
g('sub',-77,-96,67,96,3,4,64);g('sub',-46,-211,-33,-96,1,1,64);g('sub',-33,-211,48,-199,1,1,64);g('sub',-46,96,-4,132,1,1,64)
g('f0',-92,-182,62,-108,3,2,64);g('f1',-80,-57,96,38,3,2,64);g('f2',-89,82,65,158,3,2,64)
g('patio',-112,-254,112,254,4,8,48)
os.makedirs('fim',exist_ok=True);json.dump(P,open('fim/plano.json','w'))
for n in P:
    for k,(a,b,c,d,pm) in enumerate(P[n]):
        f=f'fim/{n}_{k}.png'
        if os.path.exists(f):continue
        t=time.time();r=subprocess.run(['.venv/bin/python','mapa.py',n,'fim/tmp.png',*map(str,(a,b,c,d,pm)),'4' if n=='sub' else '3'],capture_output=True,text=True)
        if 'FEITO' in r.stdout:os.replace('fim/tmp.png',f)
        print(f,round(time.time()-t),r.stderr[-300:] if 'FEITO' not in r.stdout else '',[l for l in r.stdout.split('\n') if 'falhou' in l][:3],flush=True)
