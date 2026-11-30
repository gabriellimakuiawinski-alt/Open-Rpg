# Varredura visual do tabletop: abre cada painel no celular e no computador (mestre e jogador)
# e procura erros de console e problemas de layout. Uso: PGDB=vis python3 vis_mesa.py
import os, json
from lib import *
from vis import CHECK, OUT
d = seed()
res = {}
PAIN = [
  ("base", None),
  ("sala", "[data-a=rm]"),
  ("menu", "[data-a=dm]"),
  ("dados", "[data-a=dice]"),
  ("musica", "[data-a=mus]"),
  ("assets", "[data-a=da]"),
  ("mapas", ["[data-a=dm]", "[data-a=m_maps]"]),
  ("ordem", ["[data-a=dm]", "[data-a=m_ord]"]),
  ("notas", ["[data-a=dm]", "[data-a=m_nt]"]),
  ("token", "TOKEN"),
  ("ferr_nevoa", "[data-t=fog]"),
  ("ferr_parede", "[data-t=wall]"),
  ("ferr_interior", "[data-t=int]"),
  ("ferr_luz", "[data-t=lz]"),
  ("ferr_regua", "[data-t=rul]"),
]
with sync_playwright() as p:
    b = p.chromium.launch()
    for user in ("M", "J"):
        for sz, w, h in (("cel", 390, 844), ("pc", 1366, 800)):
            pg = abre(b, user, d); pg.set_viewport_size({"width": w, "height": h}); pg.wait_for_timeout(800)
            for nome, act in PAIN:
                k = f"mesa_{nome}_{user}_{sz}"; n0 = len(pg.errs)
                try:
                    pg.reload(); pg.wait_for_function("document.getElementById('cs')&&/salvo/.test(document.getElementById('cs').textContent)",timeout=15000); pg.wait_for_timeout(400); n0 = len(pg.errs)
                    if act == "TOKEN":
                        pg.evaluate(f"(()=>{{sel=S.tok.find(t=>t.id=='{d['tGob']}');tmOpen=true;ui();place()}})()")
                    elif isinstance(act, list):
                        ok = True
                        for a in act:
                            if pg.locator(a).first.is_visible(): pg.click(a); pg.wait_for_timeout(350)
                            else: ok = False
                        if not ok: continue
                    elif act:
                        if not pg.locator(act).first.is_visible(): continue
                        pg.click(act)
                    pg.wait_for_timeout(500)
                    pg.screenshot(path=f"{OUT}/{k}.png")
                    lay = pg.evaluate(CHECK)
                except Exception as e:
                    lay = ["falhou: " + str(e)[:200]]
                res[k] = dict(erros=[e for e in pg.errs[n0:] if 'net::' not in e], layout=lay)
            pg.ctx.close()
    b.close()
json.dump(res, open(OUT + "/res_mesa.json", "w"), ensure_ascii=False, indent=1)
for k, v in res.items():
    if v['erros'] or v['layout']:
        print("==", k)
        for e in v['erros']: print("  ERRO:", e[:300])
        for e in v['layout']: print("  LAYOUT:", e[:300])
