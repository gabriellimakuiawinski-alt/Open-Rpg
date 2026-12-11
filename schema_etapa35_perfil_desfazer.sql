-- Desfaz a etapa 35 (APAGA as fotos e apelidos). Só para emergência.
drop trigger if exists apelido_trava on public.campanha_membros;
drop function if exists public.apelido_trava();
drop function if exists public.definir_apelido(uuid, text);
drop trigger if exists perfil_travas on public.profiles;
drop function if exists public.perfil_travas();
drop trigger if exists limite_ritmo on public.profiles;
drop trigger if exists limite_tamanho on public.profiles;
create trigger limite_tamanho before insert or update on public.profiles for each row execute function public.limite_tamanho('nome', '300');
drop policy if exists avatares_ver on storage.objects;
drop policy if exists avatares_enviar on storage.objects;
drop policy if exists avatares_apagar on storage.objects;
alter table public.campanha_membros drop column if exists apelido;
alter table public.profiles drop column if exists foto;
