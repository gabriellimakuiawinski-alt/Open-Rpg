-- Etapa 22 (03/12/2026, Fase 1): limites de tamanho e de ritmo nas gravações.
-- Antes: só o quadro tinha limite (900 mil caracteres por imagem). Uma conta podia gravar uma ficha,
-- uma cena ou uma anotação de qualquer tamanho, e gravar sem parar.
-- Agora:
--   1) limite_tamanho(coluna, bytes, coluna, bytes, ...): recusa a gravação se um campo passar do limite,
--      com mensagem em português (o site mostra a mensagem do banco no aviso de erro).
--   2) limite_ritmo(n): no máximo n gravações por minuto por conta em cada tabela. Os números são bem
--      folgados para o uso normal (arrastar 50 tokens de uma vez, digitar na ficha) e só param robôs.
-- Os limites ficam muito acima do maior valor de hoje (conferido em 03/12/2026: maior ficha 6,7 KB,
-- maior nome 38 letras, maior miniatura 7,9 KB).
-- Re-executável. Para desfazer: schema_etapa22_limites_desfazer.sql

-- 1) tamanho ---------------------------------------------------------------------------------
create or replace function public.limite_tamanho() returns trigger
language plpgsql set search_path = '' as $$
declare
  r jsonb := to_jsonb(new);
  i int := 0;
  col text; lim bigint; tam bigint;
  oque text := case tg_table_name
    when 'personagens' then 'a ficha' when 'tokens' then 'o token' when 'cenas' then 'a cena'
    when 'notas' then 'a anotação' when 'notas_jogador' then 'o caderno' when 'pedidos' then 'o pedido'
    when 'inimigos' then 'o inimigo' when 'catalogo' then 'o item' when 'loja_itens' then 'o item da loja'
    when 'lojas' then 'a loja' when 'campanhas' then 'a campanha' when 'mesas' then 'a mesa'
    when 'arquivos' then 'o arquivo' when 'profiles' then 'o perfil' when 'pastas' then 'a pasta'
    when 'playlists' then 'a playlist' when 'quadro_itens' then 'o papel do quadro'
    else 'o registro' end;
begin
  while i + 1 < tg_nargs loop
    col := tg_argv[i]; lim := tg_argv[i + 1]::bigint; i := i + 2;
    tam := coalesce(octet_length(r ->> col), 0);
    if tam > lim then
      raise exception using
        errcode = '22001',
        message = format('Não salvei: %s ficou grande demais (%s de no máximo %s).', oque,
          case when tam >= 1048576 then round(tam / 1048576.0, 1) || ' MB' when tam >= 1024 then round(tam / 1024.0) || ' KB' else tam || ' letras' end,
          case when lim >= 1048576 then round(lim / 1048576.0, 1) || ' MB' when lim >= 1024 then round(lim / 1024.0) || ' KB' else lim || ' letras' end)
          || case when tg_table_name = 'personagens' and col = 'dados' then ' Tire algumas imagens dos Documentos da ficha.' else ' Diminua o texto ou as imagens.' end;

    end if;
  end loop;
  return new;
end $$;

-- 2) ritmo -------------------------------------------------------------------------------------
create table if not exists public.limite_uso (
  user_id uuid not null,
  tabela  text not null,
  janela  timestamptz not null default now(),
  n       int not null default 0,
  primary key (user_id, tabela)
);
alter table public.limite_uso enable row level security; -- sem política: ninguém lê nem grava pela API
revoke all on public.limite_uso from anon, authenticated;

create or replace function public.limite_ritmo() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  u uuid := auth.uid();
  lim int := coalesce(tg_argv[0]::int, 300);
  k int;
begin
  -- gravação interna (gatilho dentro de gatilho, ou sem conta logada): não conta
  if u is null or pg_trigger_depth() > 1 then
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  insert into public.limite_uso as l (user_id, tabela, janela, n) values (u, tg_table_name, now(), 1)
  on conflict (user_id, tabela) do update
    set n = case when l.janela < now() - interval '1 minute' then 1 else l.n + 1 end,
        janela = case when l.janela < now() - interval '1 minute' then now() else l.janela end
  returning n into k;
  if k > lim then
    raise exception using
      errcode = '54000',
      message = 'Muitas alterações em pouco tempo. Espere um minuto e tente de novo.';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;

-- funções de gatilho fora da API (regra da etapa 20)
revoke all on function public.limite_tamanho() from public, anon, authenticated;
revoke all on function public.limite_ritmo() from public, anon, authenticated;

-- 3) onde vale ----------------------------------------------------------------------------------
-- tamanho (bytes)
drop trigger if exists limite_tamanho on public.personagens;
create trigger limite_tamanho before insert or update on public.personagens for each row execute function public.limite_tamanho('dados', '10485760', 'nome', '300');
drop trigger if exists limite_tamanho on public.tokens;
create trigger limite_tamanho before insert or update on public.tokens for each row execute function public.limite_tamanho('dados', '65536', 'nome', '300');
drop trigger if exists limite_tamanho on public.cenas;
create trigger limite_tamanho before insert or update on public.cenas for each row execute function public.limite_tamanho('nevoa', '2097152', 'paredes', '2097152', 'interiores', '262144', 'luzes', '262144', 'nome', '300');
drop trigger if exists limite_tamanho on public.notas;
create trigger limite_tamanho before insert or update on public.notas for each row execute function public.limite_tamanho('texto', '204800');
drop trigger if exists limite_tamanho on public.notas_jogador;
create trigger limite_tamanho before insert or update on public.notas_jogador for each row execute function public.limite_tamanho('texto', '204800');
drop trigger if exists limite_tamanho on public.pedidos;
create trigger limite_tamanho before insert or update on public.pedidos for each row execute function public.limite_tamanho('dados', '65536', 'titulo', '300', 'detalhe', '5000', 'resposta', '5000');
drop trigger if exists limite_tamanho on public.inimigos;
create trigger limite_tamanho before insert or update on public.inimigos for each row execute function public.limite_tamanho('dados', '524288', 'nome', '300');
drop trigger if exists limite_tamanho on public.catalogo;
create trigger limite_tamanho before insert or update on public.catalogo for each row execute function public.limite_tamanho('dados', '262144', 'nome', '300');
drop trigger if exists limite_tamanho on public.loja_itens;
create trigger limite_tamanho before insert or update on public.loja_itens for each row execute function public.limite_tamanho('item', '65536');
drop trigger if exists limite_tamanho on public.lojas;
create trigger limite_tamanho before insert or update on public.lojas for each row execute function public.limite_tamanho('nome', '300', 'descricao', '5000');
drop trigger if exists limite_tamanho on public.campanhas;
create trigger limite_tamanho before insert or update on public.campanhas for each row execute function public.limite_tamanho('config', '65536', 'nome', '300');
drop trigger if exists limite_tamanho on public.mesas;
create trigger limite_tamanho before insert or update on public.mesas for each row execute function public.limite_tamanho('nome', '300');
drop trigger if exists limite_tamanho on public.arquivos;
create trigger limite_tamanho before insert or update on public.arquivos for each row execute function public.limite_tamanho('nome', '300', 'miniatura', '204800');
drop trigger if exists limite_tamanho on public.profiles;
create trigger limite_tamanho before insert or update on public.profiles for each row execute function public.limite_tamanho('nome', '300');
drop trigger if exists limite_tamanho on public.pastas;
create trigger limite_tamanho before insert or update on public.pastas for each row execute function public.limite_tamanho('nome', '300');
drop trigger if exists limite_tamanho on public.playlists;
create trigger limite_tamanho before insert or update on public.playlists for each row execute function public.limite_tamanho('nome', '300');
drop trigger if exists limite_tamanho on public.quadro_itens;
create trigger limite_tamanho before insert or update on public.quadro_itens for each row execute function public.limite_tamanho('titulo', '300');

-- ritmo (gravações por minuto, por conta e por tabela)
drop trigger if exists limite_ritmo on public.tokens;
create trigger limite_ritmo before insert or update or delete on public.tokens for each row execute function public.limite_ritmo('3000');
drop trigger if exists limite_ritmo on public.personagens;
create trigger limite_ritmo before insert or update or delete on public.personagens for each row execute function public.limite_ritmo('600');
drop trigger if exists limite_ritmo on public.cenas;
create trigger limite_ritmo before insert or update or delete on public.cenas for each row execute function public.limite_ritmo('600');
drop trigger if exists limite_ritmo on public.mapas_cena;
create trigger limite_ritmo before insert or update or delete on public.mapas_cena for each row execute function public.limite_ritmo('1200');
drop trigger if exists limite_ritmo on public.arquivos;
create trigger limite_ritmo before insert or update or delete on public.arquivos for each row execute function public.limite_ritmo('600');
drop trigger if exists limite_ritmo on public.notas;
create trigger limite_ritmo before insert or update or delete on public.notas for each row execute function public.limite_ritmo('300');
drop trigger if exists limite_ritmo on public.notas_jogador;
create trigger limite_ritmo before insert or update or delete on public.notas_jogador for each row execute function public.limite_ritmo('300');
drop trigger if exists limite_ritmo on public.quadro_itens;
create trigger limite_ritmo before insert or update or delete on public.quadro_itens for each row execute function public.limite_ritmo('600');
drop trigger if exists limite_ritmo on public.quadro_ligacoes;
create trigger limite_ritmo before insert or update or delete on public.quadro_ligacoes for each row execute function public.limite_ritmo('600');
drop trigger if exists limite_ritmo on public.pedidos;
create trigger limite_ritmo before insert or update or delete on public.pedidos for each row execute function public.limite_ritmo('120');
drop trigger if exists limite_ritmo on public.inimigos;
create trigger limite_ritmo before insert or update or delete on public.inimigos for each row execute function public.limite_ritmo('300');
drop trigger if exists limite_ritmo on public.catalogo;
create trigger limite_ritmo before insert or update or delete on public.catalogo for each row execute function public.limite_ritmo('300');
