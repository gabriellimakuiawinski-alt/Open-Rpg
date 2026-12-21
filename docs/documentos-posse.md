# Documentos de campanha — etapa 41

## Mestre
Na mesa da campanha, abra o menu **Documentos e pistas**. A biblioteca mostra todos os rascunhos,
organizados pelo campo de pasta do Arquivo. **Mover de pasta** permite criar uma
pasta ao atribuir um nome (por exemplo, Hospital / Recepção). Pastas e rascunhos
são privados, inclusive para administradores que não sejam o mestre.
**Colocar na mesa** congela a imagem no idioma escolhido, abre uma confirmação e
a torna disponível a quem participa daquela mesa. A biblioteca continua com
o rascunho; recolocar ou retirar a publicação explicitamente substitui a posse
anterior. Publicações da etapa 40 são mantidas separadas.

## Jogadores
Na mesa, abra uma pista e use **Guardar no inventário**. A primeira operação
atômica que chegar ao banco ganha a posse; a pista sai da mesa. O original
pertence à conta dentro da campanha (não a uma ficha específica). A aba
Inventário da ficha mostra essas pistas à parte, com custo zero de espaços.
O dono é o único jogador capaz de abrir a imagem privada, passar ou devolver
a pista. O mestre continua tendo acesso. O botão **Passar** transfere a posse;
**Devolver** retorna à mesa de origem, se ela ainda estiver disponível.

## Quadro de investigação
**Fixar no quadro** no inventário, ou **Do meu inventário** no quadro, pede
confirmação e cria uma cópia pública da imagem para os membros da campanha.
Ela tem posição, título e fios como os demais papéis, e pode ser aberta em
tamanho completo. Fixar não transfere posse nem duplica a carta no quadro.
A cópia compartilhada continua no quadro se a posse do original mudar ou o
mestre retirar o original. Para retirar a cópia pública, apague o papel no
quadro. O autor e o mestre/admin autorizado podem organizar o papel.
O sistema não pode apagar capturas de tela feitas por quem já viu uma pista.

## Banco de dados
Aplique `schema_etapa41_posse_documentos.sql` depois da etapa 40, antes de
publicar a interface. O SQL não converte as publicações anteriores em pistas
públicas nem apaga dados. `estado=legado` mantém a audiência original.
As funções públicas invocadoras e as políticas RLS fazem a autorização. A transferência de posse usa uma função interna restrita, em esquema não exposto na API, porque o antigo portador perde visibilidade da linha. Os gatilhos
impedem alterações da imagem por jogadores e a falsificação da origem de
uma cópia fixada. Não faça rollback removendo as políticas de posse enquanto
existirem pistas privadas; isso pode expor as imagens.
Teste SQL: `tools/tests/m/perm21.sql`. Teste de interface: `tools/tests/e/t77.py`.
