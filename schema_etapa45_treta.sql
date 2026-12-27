-- =====================================================================
-- OPEN RPG — ETAPA 45 (27/12/2026): sistema "Cai pra Treta!"
-- Re-executável. Para desfazer: schema_etapa45_treta_desfazer.sql
-- Libera o valor 'treta' em campanhas.sistema e trava, na ficha, o que é do mestre:
-- estágio, PE dado pelo mestre e pontos de atributo dados pelo mestre (dados.treta.estagio, peMestre, ptsMestre).
-- =====================================================================
alter table public.campanhas drop constraint if exists campanhas_sistema_ok;
alter table public.campanhas add constraint campanhas_sistema_ok check (sistema in ('op', 'sfl', 'modular', 'proprio', 'treta'));

create or replace function public.treta_travas() returns trigger
language plpgsql security definer set search_path = '' as $$
declare k text; o jsonb;
begin
  if auth.uid() is null or new.campanha_id is null or public.c_mestre(new.campanha_id)
     or not exists (select 1 from public.campanhas c where c.id = new.campanha_id and c.sistema = 'treta') then return new; end if;
  if tg_op = 'INSERT' or old.campanha_id is distinct from new.campanha_id then o := '{}'::jsonb; else o := coalesce(old.dados->'treta', '{}'::jsonb); end if;
  if jsonb_typeof(o) <> 'object' then o := '{}'::jsonb; end if;
  if jsonb_typeof(new.dados) <> 'object' then return new; end if;
  if jsonb_typeof(new.dados->'treta') is distinct from 'object' then
    if o = '{}'::jsonb then return new; end if;
    new.dados := jsonb_set(new.dados, '{treta}', '{}'::jsonb);
  end if;
  foreach k in array array['estagio', 'peMestre', 'ptsMestre'] loop
    if (new.dados->'treta'->k) is distinct from (o->k) then
      new.dados := case when o ? k then jsonb_set(new.dados, array['treta', k], o->k) else new.dados #- array['treta', k] end;
    end if;
  end loop;
  return new;
end $$;
revoke all on function public.treta_travas() from public, anon, authenticated;
drop trigger if exists treta_travas on public.personagens;
create trigger treta_travas before insert or update on public.personagens for each row execute function public.treta_travas();
