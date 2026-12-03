-- Etapa 21 (03/12/2026): canais de tempo real privados.
-- Antes: o canal "mesa:<id>" era público. Quem soubesse o id da mesa entrava só com a chave
-- publishable e mandava rolagem ou música falsa. Agora todo canal do site é privado
-- (config: { private: true } no cliente) e o banco decide quem entra, por estas políticas
-- em realtime.messages:
--   mesa:<mesa>          ler e enviar (broadcast/presence): membro da mesa
--   quadro:<campanha>    ler: membro ou mestre da campanha
--   loja:<campanha>      ler: membro ou mestre da campanha
--   cidade:<campanha>    ler: membro ou mestre da campanha
--   ped-<ficha>          ler: quem pode ver a ficha (o RLS de personagens decide)
--   inicio, fichas       ler: qualquer conta logada (só recebem mudanças do banco, que o RLS já filtra)
-- Ninguém envia mensagem fora dos canais de mesa.
-- Depois de rodar este SQL e publicar o site: no painel do Supabase, Realtime > Settings,
-- desligar "Allow public access" (sem isso o canal público continua aceitando gente de fora).
-- Re-executável. Para desfazer: schema_etapa21_realtime_desfazer.sql

-- id no fim do nome do canal ("mesa:<uuid>" → uuid); nome que não bate vira null
create or replace function public.topico_id(t text, prefixo text) returns uuid
language sql immutable set search_path = '' as $$
  select case
    when t is not null and prefixo is not null
     and left(t, length(prefixo)) = prefixo
     and substr(t, length(prefixo) + 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then substr(t, length(prefixo) + 1)::uuid
  end
$$;
revoke all on function public.topico_id(text, text) from public, anon;
grant execute on function public.topico_id(text, text) to authenticated;

-- realtime.messages já nasce com RLS ligado no Supabase (sem política = ninguém entra no canal privado)

drop policy if exists openrpg_canal_ler on realtime.messages;
create policy openrpg_canal_ler on realtime.messages
  for select to authenticated
  using (
    (select realtime.topic()) in ('inicio', 'fichas')
    or public.eh_membro(public.topico_id((select realtime.topic()), 'mesa:'))
    or public.c_membro(public.topico_id((select realtime.topic()), 'quadro:'))
    or public.c_mestre(public.topico_id((select realtime.topic()), 'quadro:'))
    or public.c_membro(public.topico_id((select realtime.topic()), 'loja:'))
    or public.c_mestre(public.topico_id((select realtime.topic()), 'loja:'))
    or public.c_membro(public.topico_id((select realtime.topic()), 'cidade:'))
    or public.c_mestre(public.topico_id((select realtime.topic()), 'cidade:'))
    or exists (select 1 from public.personagens p
               where p.id = public.topico_id((select realtime.topic()), 'ped-'))
  );

drop policy if exists openrpg_canal_enviar on realtime.messages;
create policy openrpg_canal_enviar on realtime.messages
  for insert to authenticated
  with check (
    realtime.messages.extension in ('broadcast', 'presence')
    and public.eh_membro(public.topico_id((select realtime.topic()), 'mesa:'))
  );
