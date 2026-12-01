-- Validaciones independientes (psql -d reto_bi -f database/validaciones.sql)
-- V1-V5: los 5 KPI del escenario base (Presupuesto 80, Valoración 4.3)
SELECT count(*) AS evaluados FROM datos_escenario WHERE escenario_id='base';                                   -- esperado 30
SELECT count(*) AS seleccionados FROM datos_escenario WHERE escenario_id='base' AND costo_diario<=80 AND valoracion>=4.3; -- 8
SELECT round(100.0*count(*) FILTER (WHERE costo_diario<=80 AND valoracion>=4.3)/count(*),1) AS cumplimiento FROM datos_escenario WHERE escenario_id='base'; -- 26.7
SELECT round(avg(costo_diario),1) AS costo_medio FROM datos_escenario WHERE escenario_id='base' AND costo_diario<=80 AND valoracion>=4.3; -- 58.1
SELECT round(avg(valoracion),2) AS valoracion_media FROM datos_escenario WHERE escenario_id='base' AND costo_diario<=80 AND valoracion>=4.3; -- 4.40
-- V6: seleccionados por escenario (esperado base 8, cambio 9, conservacion 8)
SELECT escenario_id, count(*) AS seleccionados FROM datos_escenario WHERE costo_diario<=80 AND valoracion>=4.3 GROUP BY 1 ORDER BY 1;
-- V7: entran/salen en 'cambio' (esperado: entran Argentina, Brasil, Costa Rica; salen Chile, Portugal)
SELECT COALESCE(b.pais,c.pais) AS pais,
  CASE WHEN c.pais IS NOT NULL AND b.pais IS NULL THEN 'Entra' ELSE 'Sale' END AS efecto
FROM (SELECT pais FROM datos_escenario WHERE escenario_id='base' AND costo_diario<=80 AND valoracion>=4.3) b
FULL JOIN (SELECT pais FROM datos_escenario WHERE escenario_id='cambio' AND costo_diario<=80 AND valoracion>=4.3) c ON b.pais=c.pais
WHERE b.pais IS NULL OR c.pais IS NULL ORDER BY 2,1;
-- V8: conservación idéntica a base (esperado 0 filas) y duplicado eliminado (31 -> 30)
SELECT * FROM datos_escenario b JOIN datos_escenario c USING(pais)
WHERE b.escenario_id='base' AND c.escenario_id='conservacion' AND (b.costo_diario<>c.costo_diario OR b.valoracion<>c.valoracion);
SELECT * FROM etl_log WHERE escenario_id='conservacion';
-- V9: simulador, base con Presupuesto 90 y Valoración 4.2 (esperado 14 seleccionados, costo medio 63.2, valoración media 4.35)
SELECT count(*), round(avg(costo_diario),1), round(avg(valoracion),2) FROM datos_escenario WHERE escenario_id='base' AND costo_diario<=90 AND valoracion>=4.2;
-- V10: selección vacía, base + región África (esperado 0 seleccionados; la app muestra «sin resultados»)
SELECT count(*) FROM datos_escenario WHERE escenario_id='base' AND region='África' AND costo_diario<=80 AND valoracion>=4.3;
