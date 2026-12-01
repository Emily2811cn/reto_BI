# Países para viajar · Dashboard decisional (Reto BI)

Aplicación web de inteligencia de negocios que convierte los datos del reto ETL («dos fuentes, una decisión») en un dashboard interactivo.

- **Problema:** ¿a qué países viajar con un presupuesto limitado y una valoración mínima?
- **Audiencia:** viajeros o agencias pequeñas · **Alcance:** táctico · **Objetivo:** elegir una lista corta de destinos y entender qué tan sensible es esa decisión.
- **Regla de decisión:** costo diario ≤ presupuesto **y** valoración ≥ mínimo (base: $80 y 4.3).

## Tecnologías
React + Vite + Recharts (frontend) · FastAPI + psycopg2 (backend) · PostgreSQL 16 · Docker Compose (solo la BD).

## Arquitectura
```
React (filtros, KPIs, gráficos, simulador)  ──HTTP/JSON──▶  FastAPI (consultas parametrizadas)  ──▶  PostgreSQL
                                                          credenciales solo en .env del servidor
```
Tablas: `escenarios`, `datos_escenario` (granularidad: país × escenario), `paises_base`, `etl_log`. Endpoints: `/api/meta`, `/api/kpis`, `/api/paises`, `/api/composicion`, `/api/comparacion`.

## Capturas

### Dashboard general
![Dashboard general](screenshots/captura1.png)

### Filtros por región y simulador de decisiones
![Filtros por región y simulador de decisiones](screenshots/captura2.png)

### Comparación de escenarios
![Comparación de escenarios](screenshots/captura3.png)

### Ficha de un país
![Ficha de un país](screenshots/captura4.png)

## Instalación y ejecución

### Requisitos
- Docker Desktop
- Python 3.10 o superior
- Node.js 18 o superior

### Windows PowerShell
```powershell
Copy-Item .env.example .env
# Edita DB_PASSWORD en el archivo .env antes de iniciar Docker.

docker compose up -d

cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```

Abre una segunda terminal:
```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

- Aplicación: http://localhost:5173
- API: http://localhost:8000
- Documentación de la API: http://localhost:8000/docs
- PostgreSQL de Docker: `localhost:55433`

**Sin Docker:** crea la BD `reto_bi` en PostgreSQL, cambia `DB_PORT=5432` en `.env` y ejecuta:
```powershell
psql -d reto_bi -f database/datos.sql
```

## Inicializar la base de datos con tus datos del ETL
`database/datos.sql` trae datos de ejemplo. Para usar los de tu ETL, deja en `datos_escenario(escenario_id, pais, region, costo_diario, valoracion)` los datos limpios de tus tres escenarios (`base`, `cambio`, `conservacion`), la tabla `escenarios` con tus umbrales y `etl_log` con filas crudas/limpias.

## Funcionalidades
Selector de escenario · filtros de región y estado · 6 KPI · 3 gráficos (barras, dispersión, apiladas) · tabla de detalle · drill-down/roll-up · comparación base vs. variantes · simulador de umbrales sin escribir en la BD · estados de carga, error y vacío · diseño responsive y modo oscuro.

## Documentación
[Diseño](docs/diseno.md) · [Wireframe](docs/wireframe.svg) · [Diccionario de KPI](docs/indicadores.md) · [Validaciones](docs/validaciones.md) · [Hallazgos](docs/hallazgos.md) · [`validaciones.sql`](database/validaciones.sql)

## Video de demostración
https://drive.google.com/file/d/1X4aRssefEv-1SHTIbrH1Q-C1dTKsjnqy/view?usp=sharing