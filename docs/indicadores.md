# Diccionario de KPI

Granularidad: un registro por país y escenario (`datos_escenario`). Filtros aplicables: escenario, región, umbrales del simulador.

| KPI | Significado | Fórmula | Unidad | Referencia | Dirección esperada | Interpretación / responsable / acción |
|---|---|---|---|---|---|---|
| Países evaluados | Universo bajo análisis | `COUNT(*)` | países | Total (30) | Estable | Verifica cobertura de datos. Resp.: analista de datos. |
| Seleccionados | Países que cumplen costo ≤ presupuesto y valoración ≥ mínimo | `COUNT(*) FILTER (cond)` | países | Selección original | ↑ más opciones | Define la lista corta de destinos. Resp.: viajero/agencia. |
| Cumplimiento | Proporción del universo que cumple | `seleccionados / evaluados × 100` | % | Escenario base | ↑ | Si es bajo, la regla es muy estricta: revisar umbrales. |
| Costo medio diario | Gasto promedio de los seleccionados | `AVG(costo_diario)` de seleccionados | USD/día | Presupuesto máximo | ↓ | Estima el gasto real del viaje. Resp.: quien arma el presupuesto. |
| Valoración media | Calidad promedio de los seleccionados | `AVG(valoracion)` de seleccionados | 1–5 | Mínimo exigido | ↑ | Confirma que la calidad no se sacrifica por precio. |
| Variación vs. base | Cambio en seleccionados respecto a la base | `seleccionados − seleccionados_base` | países | Escenario base (umbrales originales) | 0 si se conserva la decisión | Señala sensibilidad de la decisión a los datos o umbrales. |
