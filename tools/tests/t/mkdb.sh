#!/bin/bash
# recria o banco de teste "e2e" com o schema real
P="psql -h /tmp/pgtest -p 54329 -U postgres -v ON_ERROR_STOP=1 -q"
$P -d postgres -c "drop database if exists e2e" -c "create database e2e" || exit 1
D="$(cd "$(dirname "$0")" && pwd)"; S=$D; R="$(cd "$D/../../.." && pwd)"
for f in $S/stub.sql $R/schema.sql $R/schema_etapa2.sql $R/schema_etapa2b.sql $R/schema_etapa3.sql $R/schema_etapa3.sql $R/schema_etapa3b_musica.sql $R/schema_etapa4.sql $R/schema_etapa5.sql $R/schema_etapa6_livro.sql $R/schema_etapa6b_rituais.sql $R/schema_etapa6c_origens.sql $R/schema_etapa6d_itens.sql $R/schema_etapa7_quadro.sql $R/schema_etapa8_pedidos.sql $R/schema_etapa9_inimigos.sql $R/schema_etapa9b_bestiario.sql $R/schema_etapa9c_ameacas.sql $R/schema_etapa9d_enigmas.sql $R/schema_etapa10_amaldicoados.sql $R/schema_etapa11_regras.sql $R/schema_etapa12_itens_fx.sql $R/schema_etapa13_sah_itens.sql $R/schema_etapa14_sfl.sql $R/schema_etapa15_sah_livro.sql $R/schema_etapa16_interiores.sql $R/schema_etapa17_luzes.sql $R/schema_etapa18_cidade.sql $R/schema_etapa19_cidade_cenarios.sql $R/schema_etapa20_otimizacao.sql $R/schema_etapa21_realtime.sql $R/schema_etapa22_limites.sql $R/schema_etapa23_central_mestre.sql $R/schema_etapa24_historico.sql $R/schema_etapa25_quadro_v2.sql $R/schema_etapa26_ambiente.sql $R/schema_etapa27_cinema.sql $R/schema_etapa28_sistema_proprio.sql $R/schema_etapa29_audio_espacial.sql $R/schema_etapa30_nevoa_servidor.sql $R/schema_etapa31_sfl_acoes.sql $R/schema_etapa32_sfl_pin.sql $R/schema_etapa33_historico_conector.sql $R/schema_etapa34_campanha_mesa.sql $R/schema_etapa35_perfil.sql; do
  $P -d e2e -f $f > /tmp/mkdb.out 2>&1 || { echo "ERRO em $f"; cat /tmp/mkdb.out; exit 1; }
done
echo "banco e2e pronto (schema 1 + 2 + 2b, 2b rodado duas vezes)"
