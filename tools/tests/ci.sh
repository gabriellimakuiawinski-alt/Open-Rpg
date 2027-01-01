#!/bin/bash
# Testes automáticos (GitHub Actions ou qualquer máquina com Postgres 16, psql e o Chromium do Playwright).
#   bash tools/tests/ci.sh banco-local    sobe o Postgres de teste em /tmp/pgtest (porta 54329) e cria os papéis
#   bash tools/tests/ci.sh checagens      mesa.html gerado está em dia + supabase.js igual ao do npm + regras do SFL (node)
#   bash tools/tests/ci.sh permissoes     testes SQL de permissão (run3, perm4 a perm19)
#   bash tools/tests/ci.sh e2e t1 t2 ...  testes de navegador (cada um num banco recém-criado)
# Sai com erro se algum teste falhar. Falhas só de rede (fontes do Google bloqueadas, net::ERR_...) não contam.
set -u
R="$(cd "$(dirname "$0")/../.." && pwd)"; T="$R/tools/tests"
P="psql -h /tmp/pgtest -p 54329 -U postgres -X -q"
cmd="${1:-}"; shift || true
falhou=0
case "$cmd" in
banco-local)
  BIN=$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)
  [ -n "$BIN" ] || { echo "Postgres não encontrado"; exit 1; }
  run(){ if [ "$(id -u)" = 0 ]; then su postgres -c "$*"; else bash -c "$*"; fi; }
  mkdir -p /tmp/pgtest; [ "$(id -u)" = 0 ] && chown postgres /tmp/pgtest
  [ -d /tmp/pgtest/data ] || run "$BIN/initdb -D /tmp/pgtest/data -U postgres -A trust" >/dev/null
  pg_isready -h /tmp/pgtest -p 54329 >/dev/null 2>&1 || run "$BIN/pg_ctl -D /tmp/pgtest/data -o '-p 54329 -k /tmp/pgtest' -l /tmp/pgtest/log -w start" >/dev/null
  for r in "authenticated nologin" "anon nologin" "service_role nologin bypassrls"; do
    $P -d postgres -c "do \$\$ begin create role $r; exception when duplicate_object then null; end \$\$" >/dev/null
  done
  echo "Postgres de teste pronto";;
checagens)
  cd "$R"
  python3 tools/build/build.py >/dev/null && git diff --quiet -- mesa.html || { echo "XX mesa.html desatualizado: rode python3 tools/build/build.py"; git --no-pager diff --stat -- mesa.html; falhou=1; }
  V=libs/@supabase/supabase-js@2.118.0/supabase.js
  d=$(mktemp -d); (cd "$d" && npm pack @supabase/supabase-js@2.118.0 >/dev/null 2>&1 && tar xzf supabase-supabase-js-2.118.0.tgz)
  if cmp -s "$d/package/dist/umd/supabase.js" "$V"; then echo "ok   $V igual ao pacote do npm"; else echo "XX   $V diferente do pacote do npm"; falhou=1; fi
  rm -rf "$d"
  # autorizar.html (aprovação do conector) tem de ter a mesma CSP das outras páginas e nenhum script de fora
  csp(){ grep -o '<meta http-equiv="Content-Security-Policy"[^>]*>' "$1" | head -1; }
  if [ -n "$(csp autorizar.html)" ] && [ "$(csp autorizar.html)" = "$(csp mestre.html)" ]; then echo "ok   autorizar.html: CSP igual à das outras páginas"; else echo "XX   autorizar.html: CSP diferente da mestre.html"; falhou=1; fi
  if grep -Eq '<script[^>]+src="https?:' autorizar.html; then echo "XX   autorizar.html carrega script de fora"; falhou=1; fi
  # a função do conector não pode ter chave secret/service_role
  if grep -rEiq 'service_role|SUPABASE_SERVICE|sb_secret' supabase/functions; then echo "XX   chave secret em supabase/functions"; falhou=1; else echo "ok   supabase/functions sem chave secret"; fi
  out=$(node tools/tests/u/sfl-motor.test.js 2>&1); echo "regras SFL (node): $(echo "$out" | tail -1)"; echo "$out" | grep -q '^PASSOU' || { echo "$out" | grep XX; falhou=1; }
  out=$(node tools/tests/u/sfl-base.test.js 2>&1); echo "base e veículos SFL (node): $(echo "$out" | tail -1)"; echo "$out" | grep -q '^PASSOU' || { echo "$out" | grep XX; falhou=1; }
  out=$(node tools/tests/u/treta.test.js 2>&1); echo "regras Cai pra Treta (node): $(echo "$out" | tail -1)"; echo "$out" | grep -q '^PASSOU' || { echo "$out" | grep XX; falhou=1; };;
permissoes)
  out=$(bash "$T/m/run3.sh" 2>&1); echo "$out" | tail -1; echo "$out" | grep -q "falhas: 0" || { echo "$out" | grep "XX"; falhou=1; }
  for f in perm4 perm5 perm6 perm7 perm8 perm9 perm10 perm11 perm12 perm13 perm14 perm15 perm16 perm17 perm18 perm19 perm20 perm21 perm22 perm23 perm24 perm25 perm26 perm27 perm28 perm29; do
    bash "$T/t/mkdb.sh" >/dev/null || { echo "XX mkdb"; exit 1; }
    out=$($P -d e2e -f "$T/m/$f.sql" 2>&1)
    ok=$(echo "$out" | grep -c '^  ok'); xx=$(echo "$out" | grep -c '^  XX'); er=$(echo "$out" | grep -c 'ERROR')
    echo "$f: ok=$ok falhas=$xx erros=$er"
    [ "$xx" = 0 ] && [ "$er" = 0 ] && [ "$ok" -gt 0 ] || { echo "$out" | grep -E '^  XX|ERROR'; falhou=1; }
  done;;
e2e)
  cd "$T/e"
  for t in "$@"; do
    bash "$T/t/mkdb.sh" >/dev/null || { echo "XX mkdb"; exit 1; }
    out=$(timeout 600 python3 "$t.py" 2>&1); rc=$?
    ruins=$(echo "$out" | grep -E '^\s+XX' | grep -v 'net::ERR_' )
    if [ $rc -ne 0 ] && [ -z "$ruins" ] && ! echo "$out" | grep -q '^FALHOU:'; then ruins="(terminou com erro $rc sem relatório)"; fi
    if [ -n "$ruins" ]; then echo "XX $t"; echo "$ruins" | head -20; echo "$out" | grep -E 'Error|Traceback' | head -5; falhou=1
    else echo "ok $t $(echo "$out" | grep -E '^PASSOU:' | tail -1)"; fi
  done;;
*) echo "uso: ci.sh banco-local | checagens | permissoes | e2e t1 t2 ..."; exit 2;;
esac
exit $falhou
