-- Etapa 37 (11/12/2026): sessões da chamada de voz (SFU da Cloudflare) e trava de gasto do mês.
-- Rodar depois da etapa 36. Re-executável. Desfazer: schema_etapa37_voz_sessoes_desfazer.sql
-- Só a função "voz" (Edge Function, com a conta logada) e o site chamam estas funções.
-- Trava: a estimativa do mês passa de 800 GB -> ninguém entra em chamada até o mês virar (grátis da Cloudflare: 1.000 GB).

create table if not exists public.voz_sessoes (
  sessao text primary key check (sessao ~ '^[A-Za-z0-9_-]{8,100}$'),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  canal_id uuid not null references public.voz_canais(id) on delete cascade,
  criado_em timestamptz not null default now(),
  visto_em timestamptz not null default now()
);
create index if not exists voz_sessoes_canal_idx on public.voz_sessoes(canal_id, visto_em);
create index if not exists voz_sessoes_user_idx on public.voz_sessoes(user_id);
alter table public.voz_sessoes enable row level security;
revoke all on public.voz_sessoes from anon, authenticated;

create table if not exists public.voz_uso (
  mes date primary key,
  gb numeric not null default 0,
  atualizado_em timestamptz not null default now()
);
alter table public.voz_uso enable row level security;
revoke all on public.voz_uso from anon, authenticated;

-- uso estimado do mês (GB) e o limite
create or replace function public.voz_uso_mes() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('gb', coalesce((select gb from public.voz_uso where mes = date_trunc('month', now())::date), 0), 'limite', 800)
$$;

-- registra a sessão recém-criada na Cloudflare (a função "voz" chama logo depois de criar)
create or replace function public.voz_registrar(p_canal uuid, p_sessao text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Entre na sua conta.'; end if;
  if not public.voz_pode(p_canal) then raise exception using errcode = '42501', message = 'Você não pode entrar neste canal.'; end if;
  if (public.voz_uso_mes() ->> 'gb')::numeric >= 800 then
    raise exception using errcode = '54000', message = 'O limite grátis de chamadas deste mês acabou. Volta no dia 1.';
  end if;
  -- uma sessão por conta: a antiga sai
  delete from public.voz_sessoes where user_id = auth.uid() or visto_em < now() - interval '1 day';
  insert into public.voz_sessoes(sessao, user_id, canal_id) values (p_sessao, auth.uid(), p_canal);
end $$;

-- dono da sessão? devolve o canal
create or replace function public.voz_dono(p_sessao text) returns uuid
language sql stable security definer set search_path = '' as $$
  select s.canal_id from public.voz_sessoes s
  where s.sessao = p_sessao and s.user_id = auth.uid() and public.voz_pode(s.canal_id)
$$;

-- posso puxar o áudio/vídeo da sessão remota? (mesmo canal, viva há menos de 3 minutos)
create or replace function public.voz_pode_puxar(p_minha text, p_remota text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.voz_sessoes m join public.voz_sessoes r on r.canal_id = m.canal_id
    where m.sessao = p_minha and m.user_id = auth.uid() and r.sessao = p_remota
      and r.visto_em > now() - interval '3 minutes' and public.voz_pode(m.canal_id))
$$;

-- a cada minuto: marca a sessão viva e soma o uso estimado (faixas recebidas)
-- áudio ~0,05 Mbps, câmera ~0,6 Mbps, tela ~1,5 Mbps; mais 10% de sobra
create or replace function public.voz_ping(p_sessao text, p_aud int, p_vid int, p_tela int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s record; seg numeric; add numeric; m_mes date := date_trunc('month', now())::date;
begin
  select * into s from public.voz_sessoes where sessao = p_sessao and user_id = auth.uid();
  if not found then raise exception using errcode = '42704', message = 'Sessão encerrada.'; end if;
  seg := least(180, greatest(0, extract(epoch from now() - s.visto_em)));
  add := seg * (least(greatest(coalesce(p_aud, 0), 0), 20) * 0.05
              + least(greatest(coalesce(p_vid, 0), 0), 20) * 0.6
              + least(greatest(coalesce(p_tela, 0), 0), 4) * 1.5) * 1.1 / 8 / 1000;
  update public.voz_sessoes set visto_em = now() where sessao = p_sessao;
  insert into public.voz_uso(mes, gb) values (m_mes, add)
    on conflict (mes) do update set gb = public.voz_uso.gb + excluded.gb, atualizado_em = now();
  return public.voz_uso_mes();
end $$;

create or replace function public.voz_sair(p_sessao text) returns void
language sql security definer set search_path = '' as $$
  delete from public.voz_sessoes where sessao = p_sessao and user_id = auth.uid()
$$;

revoke all on function public.voz_uso_mes() from public, anon;
revoke all on function public.voz_registrar(uuid, text) from public, anon;
revoke all on function public.voz_dono(text) from public, anon;
revoke all on function public.voz_pode_puxar(text, text) from public, anon;
revoke all on function public.voz_ping(text, int, int, int) from public, anon;
revoke all on function public.voz_sair(text) from public, anon;
grant execute on function public.voz_uso_mes(), public.voz_registrar(uuid, text), public.voz_dono(text),
  public.voz_pode_puxar(text, text), public.voz_ping(text, int, int, int), public.voz_sair(text) to authenticated;

drop trigger if exists limite_ritmo on public.voz_sessoes;
create trigger limite_ritmo before insert or update or delete on public.voz_sessoes
  for each row execute function public.limite_ritmo('120');
