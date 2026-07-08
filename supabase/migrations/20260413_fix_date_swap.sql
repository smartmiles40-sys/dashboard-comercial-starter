-- Corrige swap de dia/mês em registros importados do Bitrix via Make
-- Problema: datas no formato DD/MM/YYYY foram interpretadas como MM/DD/YYYY
-- Exemplo: 06/04/2026 (6 de abril) foi armazenado como 2026-06-04 (4 de junho)
-- Regra: se dia = 04 e mês ≠ 04 e ano = 2026, inverter mês e dia

UPDATE negocios
SET
  data_mql = CASE
    WHEN data_mql IS NOT NULL
     AND EXTRACT(YEAR  FROM data_mql) = 2026
     AND EXTRACT(DAY   FROM data_mql) = 4
     AND EXTRACT(MONTH FROM data_mql) != 4
    THEN ('2026-04-' || LPAD(EXTRACT(MONTH FROM data_mql)::int::text, 2, '0'))::date
    ELSE data_mql
  END,

  data_sql = CASE
    WHEN data_sql IS NOT NULL
     AND EXTRACT(YEAR  FROM data_sql) = 2026
     AND EXTRACT(DAY   FROM data_sql) = 4
     AND EXTRACT(MONTH FROM data_sql) != 4
    THEN ('2026-04-' || LPAD(EXTRACT(MONTH FROM data_sql)::int::text, 2, '0'))::date
    ELSE data_sql
  END,

  data_agendamento = CASE
    WHEN data_agendamento IS NOT NULL
     AND EXTRACT(YEAR  FROM data_agendamento) = 2026
     AND EXTRACT(DAY   FROM data_agendamento) = 4
     AND EXTRACT(MONTH FROM data_agendamento) != 4
    THEN ('2026-04-' || LPAD(EXTRACT(MONTH FROM data_agendamento)::int::text, 2, '0'))::date
    ELSE data_agendamento
  END,

  data_reuniao_realizada = CASE
    WHEN data_reuniao_realizada IS NOT NULL
     AND EXTRACT(YEAR  FROM data_reuniao_realizada) = 2026
     AND EXTRACT(DAY   FROM data_reuniao_realizada) = 4
     AND EXTRACT(MONTH FROM data_reuniao_realizada) != 4
    THEN ('2026-04-' || LPAD(EXTRACT(MONTH FROM data_reuniao_realizada)::int::text, 2, '0'))::date
    ELSE data_reuniao_realizada
  END,

  data_noshow = CASE
    WHEN data_noshow IS NOT NULL
     AND EXTRACT(YEAR  FROM data_noshow) = 2026
     AND EXTRACT(DAY   FROM data_noshow) = 4
     AND EXTRACT(MONTH FROM data_noshow) != 4
    THEN ('2026-04-' || LPAD(EXTRACT(MONTH FROM data_noshow)::int::text, 2, '0'))::date
    ELSE data_noshow
  END,

  data_venda = CASE
    WHEN data_venda IS NOT NULL
     AND EXTRACT(YEAR  FROM data_venda) = 2026
     AND EXTRACT(DAY   FROM data_venda) = 4
     AND EXTRACT(MONTH FROM data_venda) != 4
    THEN ('2026-04-' || LPAD(EXTRACT(MONTH FROM data_venda)::int::text, 2, '0'))::date
    ELSE data_venda
  END,

  data_venda_realizada = CASE
    WHEN data_venda_realizada IS NOT NULL
     AND EXTRACT(YEAR  FROM data_venda_realizada) = 2026
     AND EXTRACT(DAY   FROM data_venda_realizada) = 4
     AND EXTRACT(MONTH FROM data_venda_realizada) != 4
    THEN ('2026-04-' || LPAD(EXTRACT(MONTH FROM data_venda_realizada)::int::text, 2, '0'))::date
    ELSE data_venda_realizada
  END;
