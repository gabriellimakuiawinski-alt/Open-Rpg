"""Regressão do leitor: PDF com outro número de páginas, mesmo caminho, sem gerar imagens."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from pathlib import Path
import mimetypes
import re
from playwright.sync_api import expect

ROOT_LIVRO = Path(__file__).resolve().parents[3]
mimetypes.add_type("text/javascript", ".mjs")

def pdf_fixture():
    # PDF de duas páginas sem dependências, propositalmente diferente do livro.
    objs = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 400] >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 300] >>",
        b"<< /Title (Livro atualizado - teste) >>",
    ]
    out = b"%PDF-1.4\n"; offsets = [0]
    for i, obj in enumerate(objs, 1):
        offsets.append(len(out)); out += str(i).encode()+b" 0 obj\n"+obj+b"\nendobj\n"
    pos = len(out); out += b"xref\n0 6\n0000000000 65535 f \n"
    for offset in offsets[1:]:
        out += f"{offset:010} 00000 n \n".encode()
    return out + f"trailer\n<< /Size 6 /Root 1 0 R /Info 5 0 R >>\nstartxref\n{pos}\n%%EOF\n".encode()

def testar_livro(browser, chk):
    class Handler(SimpleHTTPRequestHandler):
        fixture = False
        def do_GET(self):
            if self.fixture and self.path.split('?')[0] == "/livros/sfl.pdf":
                data = pdf_fixture()
                self.send_response(200); self.send_header("Content-Type", "application/pdf")
                self.send_header("Content-Length", str(len(data))); self.end_headers(); self.wfile.write(data)
            else:
                super().do_GET()
        def end_headers(self):
            self.send_header("Cache-Control", "no-store")
            super().end_headers()
        def log_message(self, *_): pass
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(ROOT_LIVRO)))
    Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/livro-sfl.html?camp=c1"
    page = browser.new_page(viewport={"width": 390, "height": 844})
    errors = []
    stub = "window.Mesa={exigirLogin:async()=>({id:'u1'}),db:{from:t=>{const r={data:t=='campanhas'?{sistema:window.__SIS||'sfl'}:[{user_id:'u1'}],error:null},p=new Proxy({},{get:(_,k)=>k=='then'?f=>Promise.resolve(r).then(f):k=='maybeSingle'?()=>Promise.resolve(r):()=>p});return p}}};"
    page.route('**/comum.js*', lambda r: r.fulfill(body=stub, content_type='text/javascript'))
    page.on("pageerror", lambda e: errors.append(str(e)))
    try:
        page.goto(url)
        expect(page.locator("#status")).to_have_text(re.compile(r"^Página 1 de "), timeout=60000)
        count = int(page.locator('#n').get_attribute('max'))
        chk("leitor: abre livro real no celular", count > 0 and int(page.locator("#pg").get_attribute("width")) > 0 and int(page.locator("#pg").get_attribute("height")) > 0)
        if count > 1:
            page.click('#next')
            expect(page.locator("#status")).to_have_text(re.compile(r"^Página 2 de "), timeout=60000)
        Handler.fixture = True
        page.goto(url+"&teste=troca")
        expect(page.locator("#status")).to_have_text(re.compile(r"^Página 1 de 2 ·"), timeout=60000)
        chk("leitor: reconhece outro PDF no mesmo caminho", page.locator('#n').get_attribute('max') == '2')
        page.click('#next')
        expect(page.locator("#status")).to_have_text(re.compile(r"^Página 2 de 2 ·"), timeout=60000)
        chk("leitor: limite da nova versão é automático", page.locator('#next').is_disabled())
        page.click('#zoom')
        expect(page.locator("#status")).to_have_text(re.compile(r"^Página 2 de 2 ·"), timeout=60000)
        chk("leitor: amplia PDF no celular", page.locator("#sheet").bounding_box()["width"] > page.locator("#wrap").bounding_box()["width"])
        outra = browser.new_page(); outra.route('**/comum.js*', lambda r: r.fulfill(body="window.__SIS='op';"+stub, content_type='text/javascript'))
        pedidos = []; outra.on('request', lambda r: pedidos.append(r.url)); outra.goto(url); outra.wait_for_timeout(1500)
        chk("leitor: fora do SFL não abre nem mostra links", 'só abre em campanhas' in outra.inner_text('body') and not outra.is_visible('#leitor') and not outra.is_visible('#open') and not any(x.endswith('sfl.pdf') for x in pedidos))
        outra.goto(url.split('?')[0]); outra.wait_for_timeout(800); chk("leitor: sem campanha não abre", 'pela sua campanha' in outra.inner_text('body')); outra.close()
        chk("leitor: sem erros de script", not errors, errors)
    finally:
        page.close()
        server.shutdown()
        server.server_close()
