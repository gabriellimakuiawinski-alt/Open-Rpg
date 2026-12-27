# Atualizar o livro de regras do Search For Light

O arquivo público sempre é **`livros/sfl.pdf`** no repositório Open-Rpg.

1. Exporte a versão mais recente como PDF (preferencialmente com fontes incorporadas, sumário clicável e imagens otimizadas).
2. Renomeie o arquivo para `sfl.pdf` e substitua o anterior na pasta `livros/`.
3. Envie a alteração para o GitHub e siga o fluxo de publicação (PR, testes verdes, merge para main).
4. Após o GitHub Pages publicar, abra **Livro de regras SFL** na campanha ou ficha. Se aparecer a versão anterior, aguarde o cache expirar e atualize a página.

Não é preciso alterar HTML, JavaScript, título, quantidade de páginas, links ou banco de dados. O leitor usa a quantidade real de páginas e o sumário/metadados do PDF exportado. O histórico do Git preserva versões anteriores. O leitor só abre com `livro-sfl.html?camp=<id>` para quem participa de uma campanha SFL (27/12/2026). Atenção: o arquivo `livros/sfl.pdf` continua público no GitHub Pages para quem souber o endereço exato.

O leitor usa PDF.js 5.6.205 distribuído localmente em `libs/pdfjs-dist@5.6.205/` (licença Apache-2.0 e licenças dos componentes anexadas). Essa biblioteca e o PDF só são carregados no leitor; ele renderiza uma página por vez e usa pedidos parciais de bytes quando suportados pelo servidor. Se o servidor não suportar ranges ou o PDF não for adequado à leitura parcial, o navegador pode precisar transferir o arquivo completo. O botão Abrir PDF também permite utilizar o leitor nativo e buscar/selecionar texto. PDFs com fontes especiais não incorporadas podem exigir o leitor nativo.
