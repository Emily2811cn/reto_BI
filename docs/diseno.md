# Diseño del dashboard

| Elemento | Definición |
|---|---|
| **Audiencia** | Persona (o agencia pequeña) que planifica viajes con presupuesto limitado. |
| **Decisión** | Qué países priorizar para viajar. |
| **Alcance** | Táctico. |
| **Frecuencia** | Consulta mensual o antes de planificar un viaje, para ajustar presupuesto y exigencia de calidad. |

## Preguntas de negocio
1. ¿Qué países cumplen la regla (costo diario ≤ presupuesto y valoración ≥ mínimo)?
2. ¿Qué países entran o salen cuando cambian los datos de entrada (escenario 2) y por qué?
3. ¿Qué pasa con la selección si flexibilizo el presupuesto o la valoración (simulador)? ¿Un registro duplicado altera algo (escenario 3)?

## Justificación del stack
- **FastAPI + psycopg2:** ya trabajo con Python en el ETL, conexión directa a PostgreSQL, API en pocas líneas y documentación automática (`/docs`).
- **React + Vite + Recharts:** componentes reutilizables, estado reactivo para filtros/simulador, gráficos personalizables.
- **PostgreSQL:** obligatorio; los cálculos de la regla se hacen en SQL con parámetros (no se escribe nada al simular).
- **Docker Compose (solo BD):** reproducibilidad con un comando. Mantenibilidad: 1 archivo de backend y 1 de frontend principal.

## Justificación de gráficos
- **Barras ordenadas:** comparar países en valoración.
- **Dispersión:** relaciona costo y valoración, las dos variables de la regla; las líneas muestran los umbrales.
- **Barras apiladas:** composición de cumplimiento por región.
- No hay gráfico de líneas: los datos **no tienen dimensión temporal** (los escenarios son variantes, no períodos).

## Operaciones OLAP
- **Slice:** filtro por escenario o región. **Dice:** combinación escenario + región + estado.
- **Drill-down:** clic en una región (barras apiladas) → países de esa región → detalle de un país.
- **Roll-up:** botón «Restablecer filtros» / quitar el chip de región.

## Wireframe
Ver `docs/wireframe.svg`.
