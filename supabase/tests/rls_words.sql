-- Pruebas de la calificación por palabras (migración 028).
\set ON_ERROR_STOP on
do $$ begin
  assert public.exam_match('Promedio: 70.00 Aprobados: 2', E'Promedio: 70.00\nAprobados: 2\n'),
    'dos líneas esperadas en una sola pasan';
  assert public.exam_match(E'Promedio:   70.00\r\n\r\nAprobados: 2', E'Promedio: 70.00\nAprobados: 2'),
    'espacios de más, \r y líneas en blanco no cuentan';
  assert public.exam_match(E'Resultado:\n7 8 listo', E'7\n8'), 'texto extra alrededor pasa';
  assert not public.exam_match('Promedio: 70.0 Aprobados: 2', E'Promedio: 70.00\nAprobados: 2'),
    'el número tiene que ser igual';
  assert not public.exam_match('8 7', E'7\n8'), 'el orden importa';
  assert not public.exam_match('17 8', E'7\n8'), 'palabras completas: 17 no es 7';
  assert not public.exam_match('Promedio:70.00 Aprobados: 2', E'Promedio: 70.00\nAprobados: 2'),
    'pegar dos palabras no pasa';
end $$;
select 'OK: calificación por palabras' as resultado;
