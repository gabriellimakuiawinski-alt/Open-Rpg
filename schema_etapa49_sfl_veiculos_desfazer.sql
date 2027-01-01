-- Desfaz a etapa 49 (só emergência). Não apaga nenhum dado: os veículos continuam na campanha, mas só o mestre mexe neles.
drop function if exists public.sfl_veiculo(uuid, text, jsonb);
