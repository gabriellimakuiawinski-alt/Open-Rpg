# Arquitetura

Páginas estáticas, sem framework, sem build para o resto (só `mesa.html` é gerado).

## Arquivos
- `index.html` — início: splash, campanhas, mesas, fichas, abas, exportar. Roteamento por hash (`#/c/<uuid>`). Carrega `som.js`.
- `ficha.html` — ficha de personagem (seção Documentos, sem peso).
- `mesa.html` — tabletop. **Gerado** (ver abaixo).
- `comum.js` — define `window.LEVE` e a classe `html.leve` (celular/aparelho fraco/economia de dados/menos movimento: as páginas desligam enfeites pesados); `window.Mesa = {db, exigirLogin, sair}`; cria o cliente Supabase e a tela de login (papel com carimbo).
- `tema.css` — tokens e classes do visual "dossiê" (`--tabua --papel --pasta --tinta --carimbo --fita`, fontes Special Elite / Caveat / Hanken Grotesk). `tema-mesa.css` — tema do tabletop.
- `som.js` — ver docs/som.md.
- Módulos do tabletop: `mesa-fx.js mesa-musica.js mesa-dados.js mesa-ficha.js mesa-notas.js mesa-exportar.js` (ver docs/mesa.md).
- `sistemas.js` — `window.SIS`: sistemas (op/modular), regras de Ordem Paranormal (`derivar`, `aplicar`, `luz`, `marcos`), catálogo base (só números), dados. Usado por ficha, loja e mesa.
- `ficha-op.js` — telas e ações da ficha de Ordem Paranormal (`window.OP`). `ficha-sis.css` — peças novas e decoração por sistema (`body.sis-op` / `body.sis-modular`).
- `loja.html` — lojas e dinheiro (`?camp=<id>&ficha=<id>`): mestre gerencia, jogador compra via RPC `comprar`.
- `schema*.sql` — banco (docs/banco.md).
- `tools/` — gerador e testes (docs/testes.md).

## Como o `mesa.html` é feito
`tools/build/build.py` (orquestrador, desde 04/12/2026):
1. lê `tools/build/original/mesa-paranormal-v10.html` (tabletop original, local/IndexedDB) e corta trechos por **assinatura** (texto único da linha; `linha()` falha se a assinatura sumir ou repetir);
2. troca o armazenamento local por `tools/build/nuvem.js` (camada Supabase);
3. aplica as partes de `tools/build/partes/pNN_*.py`, cada uma com `aplicar(b)` e `b.rep(a, b, n=1)` (o trecho tem que aparecer exatamente n vezes), na ordem da lista `ORDEM` (algumas dependem do texto deixado pela anterior);
4. injeta os módulos da lista `MODULOS` (`arquivo, versão`) no fim do `<body>`. `mesa-nucleo.js` vai no `<head>` (parte p01).
Saída: `mesa.html` na raiz. A divisão em partes foi conferida byte a byte (mesmo `mesa.html` de antes).
- Para mudar comportamento do tabletop: **primeiro** um módulo `mesa-*.js` com os ganchos do `NUCLEO` (docs/mesa.md, "Núcleo e ganchos"); se não houver gancho, `b.rep()` na parte do assunto (ou parte nova em `ORDEM`), ou trecho em `nuvem.js`.
- Se um `rep()` falhar, o texto original não bate: leia o trecho no original antes de ajustar.

## Aparência e tutorial (04/12/2026, Fase 4)
- `temas.js` vai no `<head>` de **todas** as páginas (no tabletop pela parte p01): temas Dossiê (padrão), Sépia quente, Azul noturno e Contraste alto, trocando só as variáveis de cor do `tema.css`/`tema-mesa.css`; "Letras maiores" (`body{zoom:1.12}`, nunca no tabletop). Guardado no aparelho (`localStorage` `tema` e `letras_maiores`). API `window.APARENCIA` (`painel()` devolve o bloco com os botões). Escolhe no menu da conta (início) e em Menu > "Aparência e janelas" (mesa).
- `tutorial.js`: `TUTORIAL.inicia(chave, passos, {forcar})` — balões que apontam para um elemento (passo sem elemento na tela é pulado), Voltar/Próximo/Pular, setas e Esc; abre sozinho uma vez por aparelho (`localStorage tutorial_<chave>`). Tutoriais: `inicio` (index.html) e `mesa` (`mesa-janelas.js`). Os testes marcam os dois como vistos no `lib.py`/`lib2.py`.

## Cache
Supabase JS **hospedado no próprio site** desde 03/12/2026: `libs/@supabase/supabase-js@2.118.0/supabase.js` (cópia exata do pacote do npm, conferida pelo hash; licença MIT ao lado). A pasta é `libs/` e não `vendor/` de propósito: o GitHub Pages (Jekyll) pode ignorar pastas `vendor/`. Antes vinha do jsDelivr; agora nenhum script vem de fora. Para atualizar: `npm pack @supabase/supabase-js@<versão>`, copie `dist/umd/supabase.js` para uma pasta nova `libs/@supabase/supabase-js@<versão>/`, troque o caminho em todas as páginas e no `build.py`, e ajuste a versão no `tools/tests/ci.sh` (a checagem compara com o npm). Os testes trocam esse arquivo pelo `mock2.js` (rota `**/@supabase/supabase-js@2**`).

## Política de segurança (CSP)
Toda página (menos `cidade.html`, fechada) tem `<meta http-equiv="Content-Security-Policy">` logo depois do `charset`; no tabletop ela é injetada pelo `build.py`. Só deixa carregar script do próprio site (inline ainda é permitido: as páginas usam `onclick=`), estilos e fontes do Google Fonts, e falar só com o Supabase do projeto (`https://riltokltdqpccckpqmal.supabase.co` e `wss://`). Imagem/áudio: próprio site, `data:`, `blob:` e o Storage do Supabase. Só o tabletop (`mesa.html`) tem também `frame-src 'self' https://www.youtube-nocookie.com` (player do YouTube, `mesa-youtube.js`). **Host novo (CDN, API, imagem de fora) = adicionar na CSP de todas as páginas e no `build.py`**, senão o navegador bloqueia. Para conferir: `CSP=1 PGDB=vis python3 vis.py` e `vis_mesa.py` (as violações aparecem como erro de console).
Todo CSS/JS tem `?v=N`. Ao mudar um arquivo, subir o N dele (e checar se `index.html`/`ficha.html`/`build.py` usam o mesmo número para o mesmo arquivo). Já houve tela "bugada" no celular por CSS novo com JS antigo em cache.

## Escopo léxico no tabletop
Os scripts extras são *classic scripts* e enxergam as variáveis do script principal: `sb, MESA, ME, GER, DONO, VIEW, S, sel, selM, AU, Q, qi, LIB, fx, logm, toast, RC, lightsData, draw`. `GER/DONO` são definidos de forma **assíncrona**; módulos devem esperar (`MusicaSync.conectou()` é chamado quando o canal realtime entra em SUBSCRIBED) em vez de ler no carregamento.

- App (PWA): manifest.webmanifest, sw.js (desde 22/12/2026 guarda só js/css/ícones com `?v=N` e `libs/`: usa o guardado na hora e confere em segundo plano após 10 min; html, dados e imagens da mesa nunca), pwa.js, icones/ (gerados de tools/pwa/icone.svg). Tags em index/ficha/loja/quadro e injetadas no mesa.html pelo build.py.
