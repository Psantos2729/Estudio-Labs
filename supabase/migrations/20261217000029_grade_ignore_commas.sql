-- Las comas cuentan como espacio al calificar (pedido de Paolo, 2026-12-17): «Vuelto: Q499, 4 x Q100»
-- en una línea pasa contra «Vuelto: Q499» / «4 x Q100». Igual que sameOutput() del navegador.
create or replace function public.exam_words(s text)
returns text
language sql
immutable
as $$
  select ' ' || btrim(regexp_replace(coalesce(s, ''), E'[\\s,]+', ' ', 'g')) || ' ';
$$;
