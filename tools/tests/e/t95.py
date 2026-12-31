# t95 (31/12/2026): Centro Velho refeito (V14, tools/cidade/centro/).
# Ruas todas ligadas ao portão, toda casa encostada numa rua, variedade de modelos, edifícios únicos, base dos Tribais,
# locais novos escondidos do jogador até o mestre descobrir e migração que respeita o que o mestre mexeu.
import json,os,sys
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.abspath(os.path.join(HERE,"..","..",".."))
STUB=open(os.path.join(HERE,'t65.py'),encoding='utf-8').read().split('STUB=r"""',1)[1].split('"""',1)[0]
ok=[];bad=[]
def chk(n,c,x=""):(ok if c else bad).append(n+(" -> "+str(x)[:400] if (not c and x!="") else ""))
DBG=";window.__t={V14,HC,ORpublico,migrateCity,DEFAULT_DATA,H,scene,get DATA(){return DATA}};"
JS="""()=>{const V=__t.V14,G=V.FG,N=V.FNX,HC=__t.HC,st=[],vis=new Uint8Array(G.length);let tot=0,lig=0;
  for(let i=0;i<G.length;i++)if(G[i]&1)tot++;
  const k0=V.fk(HC[0],HC[1]-60);if(G[k0]&1){st.push(k0);vis[k0]=1}
  while(st.length){const k=st.pop();lig++;for(const d of [1,-1,N,-N]){const q=k+d;if(q>=0&&q<G.length&&!vis[q]&&(G[q]&1)){vis[q]=1;st.push(q)}}}
  let solta=0;for(const [x,z,,,w,dp,a] of V.TETOS){let r=false;for(let v=dp/2;v<dp/2+9&&!r;v+=1)for(const u of [-w*.3,0,w*.3]){const k=V.fk(x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a));if(k>=0&&G[k]&1){r=true;break}}if(!r)solta++}
  const d=__t.DATA,pub=__t.ORpublico(d),velho=JSON.parse(JSON.stringify(__t.DEFAULT_DATA));velho.locais.push({id:'tri_aldeia',nome:'x',tipo:'comunidade',px:700,py:201,desc:'meu texto'});__t.migrateCity(velho);const al=velho.locais.find(l=>l.id==='tri_aldeia');
  const um=__t.migrateCity(JSON.parse(JSON.stringify(d))).locais.length===d.locais.length;
  return {s:V.STAT,lig:lig/tot,solta,casas:V.TETOS.length,cv:d.locais.filter(l=>l.id.startsWith('cv_')).length,desc:d.locais.filter(l=>l.id.startsWith('cv_')&&l.descoberto).length,pub:pub.locais.filter(l=>l.id.startsWith('cv_')).length,al:[al.px,al.py,al.desc],um,
    fumo:!!__t.scene.getObjectByName('v14-fumaca'),poco:__t.H(V.LUG.cratera[0],V.LUG.cratera[1])-__t.H(V.LUG.cratera[0]+60,V.LUG.cratera[1])}}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=b.new_context(viewport={"width":1000,"height":700},bypass_csp=True);ctx.add_init_script("window.__ROLE='mestre'")
    def rt(r):
        u=r.request.url
        if 'comum.js' in u:r.fulfill(body=STUB,content_type='application/javascript')
        elif u.split('?')[0].endswith('/cidade.html'):
            h=open(ROOT+'/cidade.html',encoding='utf-8').read();i=h.rfind('</script>');r.fulfill(body=h[:i]+DBG+h[i:],content_type='text/html; charset=utf-8')
        elif u.startswith('file://'):r.continue_()
        else:r.abort()
    ctx.route('**/*',rt);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file://'+ROOT+'/cidade.html?camp=c1');pg.wait_for_function("()=>!document.getElementById('loading')",timeout=300000);pg.wait_for_timeout(1500)
    r=pg.evaluate(JS);s=r['s']
    chk("abre sem erro de script",not errs,errs)
    chk("todas as ruas ligadas ao portão",r['lig']>.995,r['lig'])
    chk("nenhuma casa longe da rua",r['solta']==0,(r['solta'],r['casas']))
    chk("casas e ruínas suficientes",s['casas']>1200 and s['ruinas']>250,s)
    m=s['modelos'];chk("16 modelos de casa em uso, nenhum domina (<=20%)",len(m)>=16 and max(m.values())<=.2*s['casas'],m)
    chk("edifícios únicos (>=29) e becos (>=80)",s['unicos']>=29 and s['becos']>=80,s)
    chk("base dos Tribais e casas tomadas por eles",s['tribais']>=60,s)
    chk("26 locais novos, nascem não descobertos",r['cv']==26 and r['desc']==0,(r['cv'],r['desc']))
    chk("versão dos jogadores sem os locais não descobertos",r['pub']==0,r['pub'])
    chk("migração não mexe no que o mestre mudou e não repete",r['al']==[700,201,'meu texto'] and r['um'],r)
    chk("fumaça das fogueiras e buraco no chão",r['fumo'] and r['poco']<-6,r)
    b.close()
print("PASSOU:",len(ok));[print("  ok  ",x) for x in ok]
print("FALHOU:",len(bad));[print("  XX  ",x) for x in bad]
sys.exit(1 if bad else 0)
