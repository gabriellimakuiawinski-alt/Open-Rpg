#!/usr/bin/env python3
# Gera a versão de uma linha de um SQL (para colar no editor do Supabase pelo celular): python3 tools/build/sql_celular.py schema_etapaN.sql
# Tira as linhas de comentário (--) e junta tudo numa linha. Não use "--" no meio de uma linha de código.
import sys, pathlib
for a in sys.argv[1:]:
    p = pathlib.Path(a); L = [l.strip() for l in p.read_text(encoding='utf-8').split('\n')]
    L = [l for l in L if l and not l.startswith('--')]
    assert not any(' --' in l for l in L), 'comentário no meio de uma linha em ' + a
    out = p.with_name(p.stem + '_celular.sql'); out.write_text(' '.join(L) + '\n', encoding='utf-8'); print(out)
