# Varredura visual: abre cada página (mestre e jogador, celular e computador),
# junta erros de console e procura problemas de layout. Capturas em /tmp/open-rpg-vis/.
# Uso: PGDB=vis python3 vis.py   (banco pronto pelo mkdb.sh)
import os, json, sys
from lib import *
from lib2 import abre_pg
OUT = "/tmp/open-rpg-vis"; os.makedirs(OUT, exist_ok=True)
CHECK = r"""(()=>{
 const W=innerWidth,H=innerHeight,r=[];
 const vis=e=>{if(e.checkVisibility&&!e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))return false;const s=getComputedStyle(e);if(s.display=='none'||s.visibility=='hidden'||+s.opacity==0)return false;const b=e.getBoundingClientRect();return b.width>0&&b.height>0};
 const nm=e=>(e.id?'#'+e.id:'')+(e.className&&typeof e.className=='string'?'.'+e.className.trim().split(/\s+/).slice(0,2).join('.'):'')+' "'+(e.innerText||e.value||e.title||'').trim().slice(0,30)+'"';
 if(document.documentElement.scrollWidth>W+2)r.push('rolagem horizontal da página: '+document.documentElement.scrollWidth+' > '+W);
 const bs=[...document.querySelectorAll('button,a.btn,.btn,[role=button],input,select,textarea')].filter(vis);
 for(const e of bs){const b=e.getBoundingClientRect();
   if(b.right>W+1||b.left<-1){let p=e.parentElement,cl=false;while(p&&p!=document.body){const s=getComputedStyle(p);if(/(auto|scroll|hidden)/.test(s.overflowX)){cl=true;break}p=p.parentElement}if(!cl)r.push('fora da tela (lado): '+nm(e)+' x='+Math.round(b.left)+'..'+Math.round(b.right))}
   if(e.tagName=='BUTTON'&&e.scrollWidth>e.clientWidth+3&&getComputedStyle(e).overflow!='visible')r.push('texto cortado no botão: '+nm(e))
 }
 const bt=bs.filter(e=>e.tagName=='BUTTON');
 for(let i=0;i<bt.length;i++)for(let j=i+1;j<bt.length;j++){const a=bt[i].getBoundingClientRect(),b=bt[j].getBoundingClientRect();
   if(bt[i].contains(bt[j])||bt[j].contains(bt[i]))continue;
   const ox=Math.min(a.right,b.right)-Math.max(a.left,b.left),oy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
   if(ox>6&&oy>6){const ea=document.elementFromPoint((Math.max(a.left,b.left)+Math.min(a.right,b.right))/2,(Math.max(a.top,b.top)+Math.min(a.bottom,b.bottom))/2);r.push('botões sobrepostos: '+nm(bt[i])+' x '+nm(bt[j]))}}
 return [...new Set(r)].slice(0,25)})()"""
if __name__ == "__main__":
    d = seed()
    camp = ids(9, 1)
    res = {}
    def run(pg, nome, extra=None):
        pg.wait_for_timeout(1500)
        if extra: extra(pg); pg.wait_for_timeout(700)
        pg.screenshot(path=f"{OUT}/{nome}.png", full_page=False)
        try: lay = pg.evaluate(CHECK)
        except Exception as e: lay = ['erro no check: ' + str(e)[:200]]
        res[nome] = dict(erros=[e for e in pg.errs if 'ERR_TUNNEL' not in e and 'net::' not in e][:15], layout=lay)
        pg.ctx.close()
    PAGES = [
      ("inicio", "index.html", None),
      ("campanha", "index.html#/c/" + camp, None),
      ("ficha", "ficha.html?id=" + d['fJ'], None),
      ("ficha_aba_inv", "ficha.html?id=" + d['fJ'], lambda pg: pg.evaluate("(()=>{const b=[...document.querySelectorAll('button,[data-t]')].find(x=>/Invent/.test(x.textContent));b&&b.click()})()")),
      ("loja", f"loja.html?camp={camp}&ficha={d['fJ']}", None),
      ("quadro", f"quadro.html?camp={camp}", None),
      ("inimigos", "inimigos.html", None),
      ("regras", "regras.html", None),
    ]
    sizes = [("cel", 390, 844), ("pc", 1366, 800)]
    only = sys.argv[1:]
    with sync_playwright() as p:
        b = p.chromium.launch()
        for user in ("M", "J"):
            for sz, w, h in sizes:
                for nome, path, extra in PAGES:
                    k = f"{nome}_{user}_{sz}"
                    if only and not any(o in k for o in only): continue
                    try:
                        pg = abre_pg(b, user, path, w=w, h=h, sess=True); run(pg, k, extra)
                    except Exception as e: res[k] = dict(erros=['falhou abrir: ' + str(e)[:300]], layout=[])
                k = f"mesa_{user}_{sz}"
                if only and not any(o in k for o in only): continue
                try:
                    pg = abre(b, user, d); pg.set_viewport_size({"width": w, "height": h}); run(pg, k)
                except Exception as e: res[k] = dict(erros=['falhou abrir: ' + str(e)[:300]], layout=[])
        b.close()
    json.dump(res, open(OUT + "/res.json", "w"), ensure_ascii=False, indent=1)
    for k, v in res.items():
        if v['erros'] or v['layout']:
            print("==", k)
            for e in v['erros']: print("  ERRO:", e[:300])
            for e in v['layout']: print("  LAYOUT:", e[:300])
