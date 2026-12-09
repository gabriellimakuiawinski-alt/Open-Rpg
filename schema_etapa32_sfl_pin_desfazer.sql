-- Desfaz a etapa 32 (PIN do Search For Light): o SFL volta a ficar livre para qualquer mestre.
drop trigger if exists sfl_pin_trava on public.campanhas;
drop function if exists public.sfl_pin_trava();
drop function if exists public.campanha_para_sfl(uuid, text);
drop function if exists public.criar_campanha_sfl(uuid, text, text);
drop function if exists public.sfl_tem_pin();
drop function if exists public.sfl_pin_confere(text);
drop function if exists public.sfl_pin_definir(text);
drop table if exists public.sfl_pin_erros;
drop table if exists public.sfl_pin;
