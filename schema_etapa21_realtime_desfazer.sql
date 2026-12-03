-- Desfaz a etapa 21 (canais privados).
-- Ordem: 1) no painel do Supabase, Realtime > Settings, ligar de novo "Allow public access";
-- 2) rodar este SQL. Sem o passo 1, o site para de receber o tempo real.
-- Observação: o site novo pede canal privado; se desfizer, publique também o site da versão
-- anterior (sem "private: true"), senão os canais privados ficam sem permissão de entrada.
drop policy if exists openrpg_canal_enviar on realtime.messages;
drop policy if exists openrpg_canal_ler on realtime.messages;
drop function if exists public.topico_id(text, text);
