# Arquivo: documentos de campanha

## Implantação (ordem)
1. Publicar a versão v4 em `Documentos-` via GitHub Pages, na raiz da branch main.
2. Executar `schema_etapa40_documentos.sql` no SQL Editor do Supabase do OpenRPG, depois das demais migrações. Em celular, pode usar `schema_etapa40_documentos_celular.sql`. Não executar o arquivo _desfazer.
3. Publicar a alteração do Open-Rpg depois da aprovação dos testes. As páginas devem permanecer na mesma origem: `https://gabriellimakuiawinski-alt.github.io/Open-Rpg/` e `https://gabriellimakuiawinski-alt.github.io/Documentos-/`. Não há script de CDN novo.

## Uso
Na campanha, abra **Documentos**. A Central do mestre e as fichas de personagem também têm atalhos.
- Mestre: botão **Abrir Arquivo** → modelo → editar → salvar rascunho (automático com atraso curto; há botão manual) → **Disponibilizar aos jogadores**. Confirme título e audiência (todos ou jogadores selecionados). O rascunho continua editável, privado e isolado.
- Jogador/admin: só biblioteca de publicações permitidas. Abrir e baixar imagem. Não recebe o JSON de origem, nem modelos privados, nem rascunhos de outras campanhas.
- Mestre: pode abrir e editar um rascunho já publicado, e repassar uma versão atualizada ao mesmo público ou escolher outro. Retirar uma publicação não elimina o rascunho; excluir um rascunho não apaga sua publicação automaticamente.
- O modo integrado não mistura o armazenamento local do Arquivo independente. Importar backups na campanha é uma escolha explícita.
- Se o quadro ou a ficha já tiverem documentos manuais, eles continuam intactos; o atalho em Documentos da ficha abre a biblioteca da campanha.

## Segurança
A aplicação carrega o iframe apenas após autenticação e conferir `campanhas.mestre_id`. O editor recebe funções do adaptador por mesma origem, não chaves secretas. RLS nas duas tabelas é a fronteira de autorização (se alguém chamar a API diretamente, as mesmas regras valem). Restrições de tipo, tamanho, audiência, campanha e ritmo complementam o RLS. O cliente não pode desfazer download já realizado por um jogador. A versão publicada é uma imagem, não contém os campos editáveis como JSON.

A implantação não depende de mudança em `mesa.html` nem de backend novo. Se ainda não rodou a migração, a página informa falha no banco em vez de liberar uma biblioteca não autorizada. A aba permanece independente da ficha pessoal e do quadro.
