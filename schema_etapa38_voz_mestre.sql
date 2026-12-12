-- Etapa 38 (11/12/2026): poderes do mestre na chamada (etapa F). Rodar depois da etapa 37. Re-executável.
-- Desfazer: schema_etapa38_voz_mestre_desfazer.sql
-- voz_mudos: quem o mestre (ou admin) silenciou para todos na campanha. Os aparelhos dos outros não tocam o áudio
--   dessa pessoa, e o aparelho dela fica mudo até o mestre liberar.
-- voz_comandos: "tirar da chamada" e "mover para outro canal", lidos só pela pessoa alvo (e por quem gere).

create table if not exists public.voz_mudos (
  campanha_id uuid not null references public.campanhas(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  por uuid not null default auth.uid(),
  criado_em timestamptz not null default now(),
  primary key (campanha_id, user_id)
);
alter table public.voz_mudos enable row level security;
drop policy if exists voz_mudos_ver on public.voz_mudos;
create policy voz_mudos_ver on public.voz_mudos for select to authenticated
  using (public.c_membro(campanha_id) or public.c_mestre(campanha_id));
drop policy if exists voz_mudos_criar on public.voz_mudos;
create policy voz_mudos_criar on public.voz_mudos for insert to authenticated
  with check (public.c_gerir(campanha_id) and user_id <> (select auth.uid())
              and not exists (select 1 from public.campanhas c where c.id = campanha_id and c.mestre_id = user_id));
drop policy if exists voz_mudos_apagar on public.voz_mudos;
create policy voz_mudos_apagar on public.voz_mudos for delete to authenticated
  using (public.c_gerir(campanha_id));
revoke all on public.voz_mudos from anon;
grant select, insert, delete on public.voz_mudos to authenticated;

create table if not exists public.voz_comandos (
  id uuid primary key default gen_random_uuid(),
  campanha_id uuid not null references public.campanhas(id) on delete cascade,
  alvo uuid not null references auth.users(id) on delete cascade,
  acao text not null check (acao in ('tirar', 'mover')),
  canal_id uuid references public.voz_canais(id) on delete cascade,
  por uuid not null default auth.uid(),
  criado_em timestamptz not null default now()
);
create index if not exists voz_comandos_alvo_idx on public.voz_comandos(alvo, criado_em);
alter table public.voz_comandos enable row level security;
drop policy if exists voz_comandos_ver on public.voz_comandos;
create policy voz_comandos_ver on public.voz_comandos for select to authenticated
  using (alvo = (select auth.uid()) or public.c_gerir(campanha_id));
drop policy if exists voz_comandos_criar on public.voz_comandos;
create policy voz_comandos_criar on public.voz_comandos for insert to authenticated
  with check (public.c_gerir(campanha_id) and alvo <> (select auth.uid())
              and not exists (select 1 from public.campanhas c where c.id = campanha_id and c.mestre_id = alvo));
revoke all on public.voz_comandos from anon;
grant select, insert on public.voz_comandos to authenticated;

-- travas: "por" é sempre quem fez; mover só para canal da mesma campanha em que o alvo pode entrar; guarda os 200 mais novos
create or replace function public.voz_mestre_travas() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.por := coalesce(auth.uid(), new.por);
  if tg_table_name = 'voz_comandos' then
    if new.acao = 'mover' and not exists (
         select 1 from public.voz_canais v where v.id = new.canal_id and v.campanha_id = new.campanha_id
           and (not v.fechado or new.alvo = any(v.permitidos))) then
      raise exception using errcode = '23514', message = 'Esse canal não serve para mover essa pessoa.';
    end if;
    if new.acao = 'tirar' then new.canal_id := null; end if;
    delete from public.voz_comandos where campanha_id = new.campanha_id and criado_em < now() - interval '1 day';
  end if;
  return new;
end $$;
revoke all on function public.voz_mestre_travas() from public, anon, authenticated;
drop trigger if exists voz_mestre_travas on public.voz_comandos;
create trigger voz_mestre_travas before insert on public.voz_comandos for each row execute function public.voz_mestre_travas();
drop trigger if exists voz_mestre_travas on public.voz_mudos;
create trigger voz_mestre_travas before insert on public.voz_mudos for each row execute function public.voz_mestre_travas();
drop trigger if exists limite_ritmo on public.voz_comandos;
create trigger limite_ritmo before insert or update or delete on public.voz_comandos for each row execute function public.limite_ritmo('60');
drop trigger if exists limite_ritmo on public.voz_mudos;
create trigger limite_ritmo before insert or update or delete on public.voz_mudos for each row execute function public.limite_ritmo('60');

do $$ begin alter publication supabase_realtime add table public.voz_mudos;
exception when duplicate_object then null; when undefined_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.voz_comandos;
exception when duplicate_object then null; when undefined_object then null; end $$;
