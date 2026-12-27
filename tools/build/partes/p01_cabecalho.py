"""Cabeçalho do tabletop: CSP, Supabase JS local, comum.js e estilos de permissão (jogador/admin).

Gerado em partes pelo tools/build/build.py (ordem fixa, ver ORDEM lá). Não mude a ordem sem rodar os testes."""

def aplicar(b):
    # ---- cabeçalho: política de segurança (CSP, 03/12/2026; mesma das outras páginas, ver docs/arquitetura.md) ----
    b.rep('<head><meta charset="utf-8">', '<head><meta charset="utf-8">'+'<meta http-equiv="Content-Security-Policy" content="default-src \'self\'; script-src \'self\' \'unsafe-inline\'; style-src \'self\' \'unsafe-inline\' https://fonts.googleapis.com; font-src \'self\' data: https://fonts.gstatic.com; img-src \'self\' data: blob: https://riltokltdqpccckpqmal.supabase.co; media-src \'self\' data: blob: https://riltokltdqpccckpqmal.supabase.co; connect-src \'self\' data: blob: https://riltokltdqpccckpqmal.supabase.co wss://riltokltdqpccckpqmal.supabase.co; frame-src \'self\' https://www.youtube-nocookie.com; worker-src \'self\' blob:; manifest-src \'self\'; object-src \'none\'; base-uri \'self\'; form-action \'self\'">')

    # ---- cabeçalho: scripts do Supabase ----
    b.rep('<input type="file" id="fob" multiple webkitdirectory hidden>\n<script>',
        '<input type="file" id="fob" multiple webkitdirectory hidden>\n<script src="libs/@supabase/supabase-js@2.118.0/supabase.js"></script>\n<script src="comum.js?v=5"></script>\n<script src="mesa-nucleo.js?v=3"></script><script src="temas.js?v=1"></script>\n<script>')
    b.rep("</style></head>", """body.jog #tb hr{display:none}
body.jog [data-t=fog],body.jog [data-t=wall],body.jog [data-a=pv],body.jog #undo,body.jog #redo,body.jog #mpb,body.jog #mp,body.jog [data-a=m_maps],body.jog [data-a=m_ord],body.jog [data-a=m_nt],body.jog [data-a=m_obs],body.jog [data-a=m_vw],body.jog .gonly,body.adm #mpb,body.adm #mp,body.adm [data-a=m_nt],body.adm [data-a=m_obs],body.adm [data-a=m_vw]{display:none!important}
#espera{position:fixed;inset:0;display:none;align-items:center;justify-content:center;flex-direction:column;gap:12px;text-align:center;padding:24px;color:var(--m);font-size:18px;pointer-events:none;z-index:1}#espera button{pointer-events:auto;background:#343954}
#mx-pick{position:fixed;inset:0;z-index:100;background:#1d2133;display:flex;align-items:center;justify-content:center;padding:16px}
#mx-pick .box{background:#2a2e44;border-radius:24px;padding:24px;width:min(420px,100%);display:flex;flex-direction:column;gap:10px;box-shadow:0 8px 32px #0009;max-height:90vh;overflow:auto}
#mx-pick h2{margin:0 0 4px;font-weight:500;font-size:24px}#mx-pick button[data-m]{justify-content:space-between;width:100%;background:#343954;padding:14px 16px;font-size:16px}#mx-pick small{color:var(--m)}
</style></head>""")
