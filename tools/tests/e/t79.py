# Mesa rápida (etapa 44): token aparece com a miniatura antes de a imagem terminar de subir, nova tentativa sozinha,
# imagem guardada no aparelho, cópia leve do token pesado, arquivos fixos guardados pelo sw.js.
from lib import *
import threading, http.server, functools
d=seed();png(S+'/tok.png',200,100)
M=q
IMG="(i=>{const m=LIB.get(i);return m&&m.img&&m.img.complete?m.img.width:0})"
class Q(http.server.SimpleHTTPRequestHandler):
    vistos=[]
    def log_message(self,*a): pass
    def do_GET(self): Q.vistos.append(self.path);super().do_GET()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=abre(b,'M',d);pj=abre(b,'J',d);pg.wait_for_timeout(1500)
    def manda(de,para,nome,arq):
        """de envia uma imagem com o Storage lento (4 s) e já põe o token; devolve (arquivo, token)"""
        de.evaluate("window.__upEspera=4000;fk='chr'");de.set_input_files('#fi',S+'/tok.png')
        espera(de,"[...LIB.values()].some(r=>r._pend)")
        i=de.evaluate("[...LIB.values()].find(r=>r._pend).id");de.evaluate(f"addTok('{i}')")
        t=None
        for _ in range(30):
            t=M(f"select to_jsonb(id::text) from public.tokens where imagem_id='{i}'")
            if t: break
            de.wait_for_timeout(100)
        chk(nome+": token gravado antes de a imagem subir",t and M(f"select to_jsonb(count(*)) from storage.objects where name like '%{i}%'")==0)
        if arq: emit(para,'arquivos','INSERT',i)
        emit(para,'tokens','INSERT',t)
        try: espera(para,IMG+f"('{i}')>0",2500);w=para.evaluate(IMG+f"('{i}')")
        except TimeoutError: w=0
        chk(nome+": o outro já vê a miniatura",w==160,w)
        chk(nome+": imagem inteira ainda não subiu",M(f"select to_jsonb(count(*)) from storage.objects where name like '%{i}%'")==0)
        return i,t
    i,t=manda(pg,pj,'mestre -> jogador',False)
    espera(pg,f"!LIB.get('{i}')._pend",8000)
    chk("quem envia avisa que terminou",pg.evaluate(f"(window.__sentEv||[]).some(m=>m.event=='mod'&&m.payload.t=='arq'&&m.payload.d.id=='{i}')"))
    pj.evaluate(f"NUCLEO.rx({{t:'arq',d:{{id:'{i}'}}}})")
    try: espera(pj,IMG+f"('{i}')==1200",1500);k=True
    except TimeoutError: k=False
    chk("com o aviso, a imagem inteira entra na hora",k)
    chk("só o arquivo novo foi pedido (não a biblioteca toda)",pj.evaluate("__calls.filter(c=>c=='select arquivos').length")<=2)
    # jogador -> mestre, sem o aviso: o caso que travava (arquivo chega antes do envio e nunca mais era pedido)
    i,t=manda(pj,pg,'jogador -> mestre',True)
    try: espera(pg,IMG+f"('{i}')==1200",15000);k=True
    except TimeoutError: k=False
    chk("sem aviso nenhum, a imagem inteira entra sozinha",k)
    pj.evaluate("NUCLEO.rx({t:'arq',d:{id:'x'}});NUCLEO.rx({t:'arq',d:null})")
    # envio recusado: nada fica pendurado
    pg.evaluate("window.__upEspera=300;window.__upFalha=1;fk='chr'");pg.set_input_files('#fi',S+'/tok.png');espera(pg,"[...LIB.values()].some(r=>r._pend)")
    i=pg.evaluate("[...LIB.values()].find(r=>r._pend).id");pg.evaluate(f"addTok('{i}')");pg.wait_for_timeout(2000)
    chk("envio recusado: arquivo some e o token fica sem imagem",M(f"select to_jsonb(count(*)) from public.arquivos where id='{i}'")==0 and pg.evaluate(f"!LIB.has('{i}')&&!S.tok.some(t=>t.i=='{i}')&&/salvo/.test(document.getElementById('cs').textContent)"))
    pg.evaluate("window.__upEspera=0;window.__upFalha=0")
    # cópia leve
    pgx.admin(f"update public.arquivos set tamanho=1500000,miniatura=null where id='{d['gob']}'")
    pg.reload();espera(pg,"/salvo/.test(document.getElementById('cs').textContent)")
    pg.evaluate("(()=>{const o=HTMLCanvasElement.prototype.toBlob;window.__lados=[];HTMLCanvasElement.prototype.toBlob=function(f,t,q){__lados.push(Math.max(this.width,this.height));return o.call(this,b=>f(new Blob([b.slice(0,900)],{type:'image/webp'})),t,q)}})()")
    pg.evaluate("LEVES.roda()");pg.wait_for_timeout(2500)
    chk("token pesado ganha cópia leve e miniatura",M(f"select to_jsonb(leve and miniatura like 'data:image/%') from public.arquivos where id='{d['gob']}'") is True and 768 in pg.evaluate("__lados"),pg.evaluate("[__lados,LEVES.off]"))
    chk("original continua guardado",M(f"select to_jsonb(count(*)) from storage.objects where name in ('{d['m']}/{d['gob']}.png','{d['m']}/{d['gob']}-leve')")==2)
    chk("mapa não ganha cópia leve",M(f"select to_jsonb(leve) from public.arquivos where id='{d['mapa']}'") is False)
    pj.reload();espera(pj,"/salvo/.test(document.getElementById('cs').textContent)")
    try: espera(pj,f"/-leve$/.test(LIB.get('{d['gob']}')._up||'')",3000);k=True
    except TimeoutError: k=False
    chk("jogador baixa a cópia leve",k)
    chk("sem erro no console",not [e for e in pg.errs+pj.errs if 'net::ERR' not in e],pg.errs+pj.errs)
    # ---------- aparelho: imagens guardadas e sw.js (precisa de http) ----------
    base=f"http://127.0.0.1:{srv.server_port}/"
    ctx=b.new_context(viewport={"width":1100,"height":800});ctx.add_init_script(CSP_REC)
    ctx.add_init_script("localStorage.setItem('me','%s');localStorage.setItem('tutorial_mesa','1');localStorage.setItem('tutorial_inicio','1')"%U['J'])
    MK=MOCK.replace("(function(){","(function(){window.__sig=0;",1).replace("async createSignedUrls(paths){","async createSignedUrls(paths){window.__sig+=paths.length;",1)
    ctx.route("**/fonts.googleapis.com/**",lambda r:r.abort())
    ctx.add_init_script(MK+";Object.defineProperty(window,'supabase',{value:window.supabase,writable:false})")
    ctx.expose_function("pgcall",lambda s:json.dumps(pgx.handle(json.loads(s)),default=str))
    ph=ctx.new_page();errs=[];ph.on("pageerror",lambda e:errs.append(str(e)))
    def carrega():
        ph.goto(base+"mesa.html?mesa="+d['m']);espera(ph,"document.getElementById('cs')&&/salvo/.test(document.getElementById('cs').textContent)")
        espera(ph,IMG+f"('{d['gob']}')==1200")
    carrega();ph.wait_for_timeout(1500)
    n=ph.evaluate("caches.open('orpg-imagens').then(c=>c.keys()).then(k=>k.map(r=>r.url))")
    chk("imagens guardadas no aparelho pelo caminho",any(u.endswith(d['gob']+'-leve') for u in n) and not any('token=' in u for u in n),n)
    chk("mapa em pedaços guardado em pedaços, nunca inteiro",any('/'+d['mapa']+'/' in u for u in n) and not any(u.endswith(d['mapa']+'.png') for u in n),n)
    ph.evaluate("navigator.serviceWorker.ready.then(()=>1)");carrega();ph.wait_for_timeout(1500)
    Q.vistos.clear()
    ph.add_init_script("window.__fet=0;const o_=window.fetch;window.fetch=function(u){if(String(u).startsWith('data:'))window.__fet++;return o_.apply(this,arguments)}")
    carrega();ph.wait_for_timeout(1000)
    chk("segunda visita: nenhuma imagem baixada de novo",ph.evaluate("__fet")==0,ph.evaluate("__fet"))
    js=[v for v in Q.vistos if '.js' in v and 'sw.js' not in v and 'pwa.js' not in v]
    chk("segunda visita: js e css saem do aparelho",not js,js[:5])
    chk("a página (html) vem sempre da rede",any(v.startswith('/mesa.html') for v in Q.vistos))
    chk("sem erro e sem violação de CSP",not errs and not ph.evaluate("window.__csp||[]"),(errs,ph.evaluate("window.__csp||[]")))
    b.close()
report()
