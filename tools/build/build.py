#!/usr/bin/env python3
"""Gera mesa.html a partir do mesa-paranormal-v10.html (original, local) + camada de nuvem.

Como funciona (detalhes em docs/arquitetura.md, seção "Núcleo do tabletop"):
1. corta o original por ASSINATURA (texto único de cada linha), não por número de linha;
2. troca o armazenamento local pela nuvem (nuvem.js);
3. aplica as partes de tools/build/partes/ na ordem de ORDEM (cada parte é um assunto);
4. injeta os módulos mesa-*.js de MODULOS no fim do <body>.

Recurso novo no tabletop: prefira um módulo mesa-*.js que use os ganchos do NUCLEO
(ferramentas, camadas de desenho, campos da cena; ver docs/mesa.md). Só crie b.rep() novo
quando não houver gancho, e numa parte nova ou na parte do assunto.
"""
import importlib.util, os, sys
sys.dont_write_bytecode = True  # partes/ sem __pycache__ no repositório

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
SRC = os.path.join(HERE, "original", "mesa-paranormal-v10.html")
NUV = os.path.join(HERE, "nuvem.js")
OUT = os.path.join(ROOT, "mesa.html")

# Partes, na ordem em que são aplicadas (algumas dependem do texto que a anterior deixou).
ORDEM = [
    "p01_cabecalho",
    "p02_nuvem_base",
    "p03_permissoes",
    "p04_ficha_dados",
    "p05_desempenho",
    "p06_luz_inventario",
    "p07_interior_luzes",
    "p08_fontes_pwa",
    "p09_area_atalhos",
    "p10_camadas",
    "p11_nevoa_servidor",
    "p12_dialogo",
    "p13_dock_leve",
    "p14_zumbi",
    "p15_andares",
    "p16_anotacoes",
    "p17_contorno",
    "p18_copiar",
]

# Módulos do tabletop carregados no fim do <body> (arquivo, versão). Mudou o arquivo? Suba a versão.
MODULOS = [
    ("sistemas.js", 11), ("sfl-dados.js", 4), ("sfl-regras.js", 5), ("sfl-motor.js", 2), ("mesa-sfl.js", 4), ("treta.js", 2), ("mesa-treta.js", 1), ("mesa-fx.js", 12), ("mesa-musica.js", 12), ("mesa-dados.js", 10),
    ("mesa-presenca.js", 2), ("mesa-area.js", 1), ("mesa-camera.js", 4), ("mesa-historico.js", 1),
    ("mesa-ficha.js", 3), ("mesa-notas.js", 11), ("mesa-interior.js", 6), ("mesa-luzes.js", 5),
    ("mesa-exportar.js", 11), ("mesa-restaurar.js", 1), ("mesa-ambiente.js", 3), ("mesa-cinema.js", 2), ("mesa-toque.js", 2), ("mesa-contorno.js", 2), ("mesa-camadas.js", 4), ("tutorial.js", 1), ("mesa-janelas.js", 1), ("mesa-ladrilhos.js", 6), ("mesa-leve.js", 1), ("mesa-voz.js", 1), ("mesa-documentos.js", 1), ("mesa-cutscene.js", 2), ("mesa-hud.js", 1), ("mesa-zumbi.js", 2), ("andares-pacote.js", 2), ("mesa-nitido.js", 3), ("mesa-andares.js", 2), ("mesa-laco.js", 4), ("mesa-anotacoes.js", 1), ("mesa-copiar.js", 1),
]


class Build:
    """Texto do mesa.html em construção. rep() exige que o trecho apareça exatamente n vezes."""

    def __init__(self, s):
        self.s = s

    def rep(self, a, b, n=1):
        c = self.s.count(a)
        assert c == n, f"esperava {n}x, achei {c}x: {a[:90]!r}"
        self.s = self.s.replace(a, b)


def linha(L, sig):
    """Índice (0 = primeira) da única linha do original que contém sig."""
    achou = [i for i, l in enumerate(L) if sig in l]
    assert len(achou) == 1, f"assinatura {sig!r}: achei {len(achou)} linhas"
    return achou[0]


def cortar(L, nuv):
    """Tira do original o armazenamento local (IndexedDB) e o backup em arquivo; põe a nuvem."""
    ini_nuvem = linha(L, "armazenamento de imagens")      # 107: começa a camada local
    load_lib = linha(L, "async function loadLib")          # 113: última linha dela
    cena0 = linha(L, "if(!VIEW){if(!S.scenes)")            # 118: cena padrão local
    assert "S.dl=s0.dl??.92}" in L[cena0 + 1]
    adopt = linha(L, "function adopt")                     # 293: backup em arquivo (sai)
    fbk = linha(L, "$('fbk').onchange")                    # 305: fim do backup
    main = linha(L, "(async()=>{try{await loadLib()}")     # 430: arranque local
    assert ini_nuvem < load_lib < cena0 < adopt < fbk < main
    novo = L[:ini_nuvem]
    novo += [nuv]
    novo += L[load_lib + 1:cena0]
    novo += ["S.scenes=[];S.cur=null;S.tok=[];S.fg=[];S.maps=[];S.walls=[];S.nt=0;S.dl=.92;S.fl=[];S.pls=[];S.notes='';"]
    novo += L[cena0 + 2:adopt]
    novo += L[fbk + 1:main]
    novo += ["nuvemMain();"]
    novo += L[main + 1:]
    return "\n".join(novo)


def carregar(nome):
    esp = importlib.util.spec_from_file_location(nome, os.path.join(HERE, "partes", nome + ".py"))
    mod = importlib.util.module_from_spec(esp)
    esp.loader.exec_module(mod)
    return mod


def gerar():
    L = open(SRC, encoding="utf-8").read().split("\n")
    nuv = open(NUV, encoding="utf-8").read().rstrip("\n")
    b = Build(cortar(L, nuv))
    for nome in ORDEM:
        carregar(nome).aplicar(b)
    tags = "".join(f'<script src="{f}?v={v}"></script>' for f, v in MODULOS)
    b.s = b.s.replace("</body>", tags + "</body>", 1)
    return b.s


if __name__ == "__main__":
    s = gerar()
    open(OUT, "w", encoding="utf-8").write(s)
    print("mesa.html gerado:", len(s), "bytes")
