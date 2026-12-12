"""Fontes do Google e etiquetas do app instalável (PWA) no <head>.

Gerado em partes pelo tools/build/build.py (ordem fixa, ver ORDEM lá). Não mude a ordem sem rodar os testes."""

def aplicar(b):
    FONTS='<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=Hanken+Grotesk:wght@400;500;700&family=Special+Elite&display=swap" rel="stylesheet" media="print" onload="this.media=\'all\'"><noscript><link href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=Hanken+Grotesk:wght@400;500;700&family=Special+Elite&display=swap" rel="stylesheet"></noscript><link rel="stylesheet" href="tema.css?v=12"><link rel="stylesheet" href="tema-mesa.css?v=11">'
    b.s=b.s.replace("</head>",FONTS+"</head>",1)
    # preconnect do Supabase no começo do <head> (a 1ª chamada à API não espera a conexão segura; desempenho 12/12/2026)
    b.rep('<meta charset="utf-8">','<meta charset="utf-8"><link rel="preconnect" href="https://riltokltdqpccckpqmal.supabase.co" crossorigin>')
    PWA='<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icones/icone-192.png"><link rel="apple-touch-icon" href="icones/apple-touch-icon.png"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><script src="pwa.js" defer></script>'
    b.s=b.s.replace("</head>",PWA+"</head>",1)
