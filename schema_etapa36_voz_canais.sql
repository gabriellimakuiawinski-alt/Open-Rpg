-- Etapa 36 (11/12/2026): canais de voz da campanha (etapa C das chamadas).
-- Rodar depois da etapa 35. Re-executável. Desfazer: schema_etapa36_voz_canais_desfazer.sql (APAGA os canais)
-- Cada campanha nasce com o canal "Geral". Só o mestre cria, renomeia, ordena e apaga.
-- Canal fechado: só o mestre e as contas em "permitidos" veem e entram.

create table if not exists public.voz_canais (
  id uuid primary key default gen_random_uuid(),
  campanha_id uuid not null references public.campanhas(id) on delete cascade,
  nome text not null,
  ordem int not null default 0,
  fechado boolean not null default false,
  permitidos uuid[] not null default '{}',
  criado_em timestamptz not null default now()
);
create index if not exists voz_canais_campanha_idx on public.voz_canais(campanha_id, ordem);
alter table public.voz_canais enable row level security;

-- quem pode ver/entrar num canal (usada também pela chamada, etapa D)
create or replace function public.voz_pode(p_canal uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.voz_canais v
    where v.id = p_canal
      and (public.c_mestre(v.campanha_id)
           or (public.c_membro(v.campanha_id) and (not v.fechado or (select auth.uid()) = any(v.permitidos)))))
$$;
revoke all on function public.voz_pode(uuid) from public, anon;
grant execute on function public.voz_pode(uuid) to authenticated;

drop policy if exists voz_canais_ver on public.voz_canais;
create policy voz_canais_ver on public.voz_canais for select to authenticated
  using (public.c_mestre(campanha_id)
         or (public.c_membro(campanha_id) and (not fechado or (select auth.uid()) = any(permitidos))));
drop policy if exists voz_canais_criar on public.voz_canais;
create policy voz_canais_criar on public.voz_canais for insert to authenticated
  with check (public.c_mestre(campanha_id));
drop policy if exists voz_canais_editar on public.voz_canais;
create policy voz_canais_editar on public.voz_canais for update to authenticated
  using (public.c_mestre(campanha_id)) with check (public.c_mestre(campanha_id));
drop policy if exists voz_canais_apagar on public.voz_canais;
create policy voz_canais_apagar on public.voz_canais for delete to authenticated
  using (public.c_mestre(campanha_id));
grant select, insert, update, delete on public.voz_canais to authenticated;

-- travas: nome limpo, campanha não muda, permitidos só da campanha, no máximo 20 canais
create or replace function public.voz_canais_travas() returns trigger language plpgsql set search_path = '' as $$
begin
  new.nome := left(regexp_replace(btrim(coalesce(new.nome, '')), '\s+', ' ', 'g'), 40);
  if new.nome = '' then raise exception using errcode = '23514', message = 'Dê um nome ao canal.'; end if;
  if tg_op = 'UPDATE' and new.campanha_id is distinct from old.campanha_id then
    raise exception using errcode = '42501', message = 'O canal não muda de campanha.';
  end if;
  new.permitidos := coalesce((select array_agg(distinct u) from unnest(coalesce(new.permitidos, '{}')) u
                              where exists (select 1 from public.campanha_membros m
                                            where m.campanha_id = new.campanha_id and m.user_id = u)), '{}');
  if tg_op = 'INSERT' and (select count(*) from public.voz_canais where campanha_id = new.campanha_id) >= 20 then
    raise exception using errcode = '54000', message = 'Limite de 20 canais por campanha.';
  end if;
  return new;
end $$;
revoke all on function public.voz_canais_travas() from public, anon, authenticated;
drop trigger if exists voz_canais_travas on public.voz_canais;
create trigger voz_canais_travas before insert or update on public.voz_canais
  for each row execute function public.voz_canais_travas();
drop trigger if exists limite_tamanho on public.voz_canais;
create trigger limite_tamanho before insert or update on public.voz_canais
  for each row execute function public.limite_tamanho('nome', '300');
drop trigger if exists limite_ritmo on public.voz_canais;
create trigger limite_ritmo before insert or update or delete on public.voz_canais
  for each row execute function public.limite_ritmo('120');

-- campanha nova nasce com o canal "Geral"
create or replace function public.voz_canal_geral() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.voz_canais(campanha_id, nome, ordem) values (new.id, 'Geral', 0);
  return new;
end $$;
revoke all on function public.voz_canal_geral() from public, anon, authenticated;
drop trigger if exists voz_canal_geral on public.campanhas;
create trigger voz_canal_geral after insert on public.campanhas
  for each row execute function public.voz_canal_geral();
-- campanhas antigas ganham o "Geral"
insert into public.voz_canais(campanha_id, nome, ordem)
select c.id, 'Geral', 0 from public.campanhas c
where not exists (select 1 from public.voz_canais v where v.campanha_id = c.id);

do $$ begin alter publication supabase_realtime add table public.voz_canais;
exception when duplicate_object then null; when undefined_object then null; end $$;

-- canal de tempo real da voz da campanha: voz:<campanha> (lista de canais ao vivo, quem está em cada canal na etapa D)
drop policy if exists openrpg_voz_ler on realtime.messages;
create policy openrpg_voz_ler on realtime.messages for select to authenticated
  using (public.c_membro(public.topico_id((select realtime.topic()), 'voz:'))
         or public.c_mestre(public.topico_id((select realtime.topic()), 'voz:')));
drop policy if exists openrpg_voz_enviar on realtime.messages;
create policy openrpg_voz_enviar on realtime.messages for insert to authenticated
  with check (realtime.messages.extension in ('broadcast', 'presence')
              and (public.c_membro(public.topico_id((select realtime.topic()), 'voz:'))
                   or public.c_mestre(public.topico_id((select realtime.topic()), 'voz:'))));
