-- Etapa 23 (03/12/2026, Fase 2): Central do mestre (mestre.html).
-- Uma tabela só para o que é do mestre na campanha: diário de sessões, missões, enciclopédia de NPCs,
-- anotações privadas e eventos do calendário do jogo. Só o mestre da campanha lê e grava
-- (nem o admin vê: são informações privadas do mestre). Os campos de cada tipo ficam em `dados`.
--   tipo 'sessao'  dados {data, resumo, proximos}
--   tipo 'missao'  dados {estado, objetivo, passos:[{t,feito}], recompensa, notas}
--   tipo 'npc'     dados {quem, local, faccao, estado, relacao, segredo, ficha}
--   tipo 'nota'    dados {texto}
--   tipo 'evento'  dados {dia, descricao}
-- A data de hoje no jogo fica em campanhas.config.hojeJogo (sem SQL).
-- Re-executável. Para desfazer: schema_etapa23_central_mestre_desfazer.sql

create table if not exists public.mestre_entradas (
  id            uuid primary key default gen_random_uuid(),
  campanha_id   uuid not null references public.campanhas(id) on delete cascade,
  tipo          text not null,
  titulo        text not null default '',
  dados         jsonb not null default '{}'::jsonb,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint mestre_entradas_tipo check (tipo in ('sessao', 'missao', 'npc', 'nota', 'evento'))
);
create index if not exists mestre_entradas_camp_idx on public.mestre_entradas(campanha_id, tipo);

alter table public.mestre_entradas enable row level security;
drop policy if exists mestre_entradas_ver on public.mestre_entradas;
create policy mestre_entradas_ver on public.mestre_entradas for select to authenticated using (public.c_mestre(campanha_id));
drop policy if exists mestre_entradas_criar on public.mestre_entradas;
create policy mestre_entradas_criar on public.mestre_entradas for insert to authenticated with check (public.c_mestre(campanha_id));
drop policy if exists mestre_entradas_editar on public.mestre_entradas;
create policy mestre_entradas_editar on public.mestre_entradas for update to authenticated using (public.c_mestre(campanha_id)) with check (public.c_mestre(campanha_id));
drop policy if exists mestre_entradas_apagar on public.mestre_entradas;
create policy mestre_entradas_apagar on public.mestre_entradas for delete to authenticated using (public.c_mestre(campanha_id));
grant select, insert, update, delete on public.mestre_entradas to authenticated;
revoke all on public.mestre_entradas from anon;

-- atualizado_em automático
create or replace function public.mestre_entradas_atualizado() returns trigger
language plpgsql set search_path = '' as $$
begin new.atualizado_em := now(); return new; end $$;
revoke all on function public.mestre_entradas_atualizado() from public, anon, authenticated;
drop trigger if exists atualizado on public.mestre_entradas;
create trigger atualizado before update on public.mestre_entradas for each row execute function public.mestre_entradas_atualizado();

-- limites (etapa 22)
drop trigger if exists limite_tamanho on public.mestre_entradas;
create trigger limite_tamanho before insert or update on public.mestre_entradas for each row execute function public.limite_tamanho('titulo', '300', 'dados', '1048576');
drop trigger if exists limite_ritmo on public.mestre_entradas;
create trigger limite_ritmo before insert or update or delete on public.mestre_entradas for each row execute function public.limite_ritmo('300');
