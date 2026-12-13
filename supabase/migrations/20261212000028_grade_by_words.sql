-- Calificación por palabras (pedido de Paolo, 2026-12-12): un caso pasa si las palabras esperadas
-- aparecen seguidas y en orden, sin importar cómo se reparten en líneas ni cuántos espacios hay entre
-- ellas. Así «Promedio: 70.00 Aprobados: 2» en una línea pasa contra dos líneas. Igual que sameOutput()
-- del navegador. El tope de 10 líneas de más (migración 020) se queda igual.

-- Las palabras separadas por un espacio y envueltas en espacios, para comparar palabras completas.
create or replace function public.exam_words(s text)
returns text
language sql
immutable
as $$
  select ' ' || btrim(regexp_replace(coalesce(s, ''), E'\\s+', ' ', 'g')) || ' ';
$$;

create or replace function public.exam_match(p_given text, p_expected text)
returns boolean
language sql
immutable
as $$
  select strpos(exam_words(p_given), exam_words(p_expected)) > 0
     and length(g) - length(replace(g, E'\n', '')) <= length(e) - length(replace(e, E'\n', '')) + 10
  from (select exam_lines(p_given) as g, exam_lines(p_expected) as e) x;
$$;
