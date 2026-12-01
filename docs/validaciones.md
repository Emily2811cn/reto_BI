# Validaciones

Consultas en `database/validaciones.sql` (V1–V10). Evidencia: capturas en `screenshots/` (guardar como `val-V*.png`).

| # | Condición evaluada | Esperado | Observado | Evidencia |
|---|---|---|---|---|
| V1 | Países evaluados, base | 30 | _completar_ | screenshots/val-V1.png |
| V2 | Seleccionados, base (80 / 4.3) | 8 | _completar_ | screenshots/val-V2.png |
| V3 | Cumplimiento, base | 26.7 % | _completar_ | screenshots/val-V3.png |
| V4 | Costo medio seleccionados, base | 58.1 | _completar_ | screenshots/val-V4.png |
| V5 | Valoración media seleccionados, base | 4.40 | _completar_ | screenshots/val-V5.png |
| V6 | Seleccionados por escenario | base 8 · cambio 9 · conservación 8 | _completar_ | screenshots/val-V6.png |
| V7 | Entran/salen en «cambio» | Entran: Argentina, Brasil, Costa Rica · Salen: Chile, Portugal | _completar_ | screenshots/val-V7.png |
| V8 | Conservación idéntica a base; duplicado 31→30 | 0 diferencias | _completar_ | screenshots/val-V8.png |
| V9 | Simulador base, presupuesto 90 y valoración 4.2 | 14 · 63.2 · 4.35 | _completar_ | screenshots/val-V9.png |
| V10 | Base + región África (sin resultados) | 0; la app muestra «Sin resultados» | _completar_ | screenshots/val-V10.png |

Completa la columna «Observado» ejecutando el SQL y comparando con lo que muestra la app.

## Evidencia visual

### V1-V5: indicadores del escenario base
![Validación de KPI del escenario base](../screenshots/val_1.png)

### V6-V9: escenarios, comparación y simulador
![Validación de escenarios y simulador](../screenshots/val_2.png)

### Evidencia adicional de consulta SQL
![Validación adicional de consulta](../screenshots/val_3.png)
