import os
from contextlib import closing
from typing import Optional

import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()
app = FastAPI(title="Reto BI · Países para viajar")
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173").split(","),
    allow_methods=["GET"],
    allow_headers=["*"],
)


def query(sql, params=None):
    """Conexión real a PostgreSQL; las credenciales viven solo en el servidor (.env)."""
    try:
        with closing(psycopg2.connect(
            host=os.getenv("DB_HOST", "localhost"), port=os.getenv("DB_PORT", "5432"),
            dbname=os.getenv("DB_NAME", "reto_bi"), user=os.getenv("DB_USER", "postgres"),
            password=os.getenv("DB_PASSWORD", ""))) as c, c.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(sql, params or {})
            return cur.fetchall()
    except psycopg2.Error as e:
        raise HTTPException(503, f"Error de base de datos: {e.pgerror or e}")


def params(escenario, region, presupuesto, valoracion):
    """Umbrales: si no se envían, se usan los originales del escenario (la simulación NO escribe en la BD)."""
    e = query("SELECT * FROM escenarios WHERE id=%(id)s", {"id": escenario})
    if not e:
        raise HTTPException(404, "Escenario no existe")
    e = e[0]
    return {"esc": escenario, "region": region or None,
            "p": presupuesto if presupuesto is not None else float(e["presupuesto_max"]),
            "v": valoracion if valoracion is not None else float(e["valoracion_min"]),
            "po": float(e["presupuesto_max"]), "vo": float(e["valoracion_min"])}


@app.get("/api/meta")
def meta():
    esc = query("""SELECT e.id, e.nombre, e.descripcion, e.presupuesto_max::float AS presupuesto_max,
        e.valoracion_min::float AS valoracion_min, l.filas_crudas, l.filas_limpias,
        (SELECT count(*) FROM datos_escenario d WHERE d.escenario_id=e.id
           AND d.costo_diario<=e.presupuesto_max AND d.valoracion>=e.valoracion_min) AS seleccionados
        FROM escenarios e JOIN etl_log l ON l.escenario_id=e.id ORDER BY e.id='base' DESC, e.id""")
    reg = query("SELECT DISTINCT region FROM paises_base ORDER BY 1")
    act = query("SELECT max(actualizado) AS a FROM escenarios")[0]["a"]
    return {"escenarios": esc, "regiones": [r["region"] for r in reg], "actualizado": act.isoformat()}


COND = "d.costo_diario <= %(p)s AND d.valoracion >= %(v)s"
WHERE = "d.escenario_id=%(esc)s AND (%(region)s::text IS NULL OR d.region=%(region)s)"


@app.get("/api/kpis")
def kpis(escenario: str = "base", region: Optional[str] = None,
         presupuesto: Optional[float] = None, valoracion: Optional[float] = None):
    q = params(escenario, region, presupuesto, valoracion)
    r = query(f"""SELECT count(*) AS evaluados,
        count(*) FILTER (WHERE {COND}) AS seleccionados,
        count(*) FILTER (WHERE d.costo_diario<=%(po)s AND d.valoracion>=%(vo)s) AS seleccionados_original,
        round(100.0*count(*) FILTER (WHERE {COND})/NULLIF(count(*),0),1)::float AS cumplimiento,
        round(avg(d.costo_diario) FILTER (WHERE {COND}),1)::float AS costo_medio,
        round(avg(d.valoracion) FILTER (WHERE {COND}),2)::float AS valoracion_media
        FROM datos_escenario d WHERE {WHERE}""", q)[0]
    b = query("""SELECT count(*) AS n FROM datos_escenario d JOIN escenarios e ON e.id=d.escenario_id
        WHERE d.escenario_id='base' AND d.costo_diario<=e.presupuesto_max AND d.valoracion>=e.valoracion_min
        AND (%(region)s::text IS NULL OR d.region=%(region)s)""", q)[0]["n"]
    r["variacion_vs_base"] = r["seleccionados"] - b
    r["seleccionados_base"] = b
    return r


@app.get("/api/paises")
def paises(escenario: str = "base", region: Optional[str] = None,
           presupuesto: Optional[float] = None, valoracion: Optional[float] = None):
    q = params(escenario, region, presupuesto, valoracion)
    return query(f"""SELECT d.pais, d.region, d.costo_diario::float AS costo, d.valoracion::float AS valoracion,
        ({COND}) AS cumple,
        (d.costo_diario<=%(po)s AND d.valoracion>=%(vo)s) AS cumple_original,
        CASE WHEN {COND} THEN 'Seleccionado'
             WHEN (d.costo_diario<=%(p)s*1.1 AND d.valoracion>=%(v)s-0.2) THEN 'Cerca del límite'
             ELSE 'Descartado' END AS clasificacion
        FROM datos_escenario d WHERE {WHERE}
        ORDER BY ({COND}) DESC, d.valoracion DESC, d.costo_diario""", q)


@app.get("/api/composicion")
def composicion(escenario: str = "base", presupuesto: Optional[float] = None,
                valoracion: Optional[float] = None):
    q = params(escenario, None, presupuesto, valoracion)
    return query(f"""SELECT d.region, count(*) FILTER (WHERE {COND}) AS cumplen,
        count(*) FILTER (WHERE NOT ({COND})) AS no_cumplen
        FROM datos_escenario d WHERE {WHERE} GROUP BY d.region ORDER BY count(*) DESC, d.region""", q)


@app.get("/api/comparacion")
def comparacion(variante: str = "cambio", region: Optional[str] = None):
    """Base vs variante, cada una con sus umbrales originales. Los escenarios NO se suman."""
    if variante == "base":
        raise HTTPException(400, "Elige una variante distinta de la base")
    q = {"var": variante, "region": region or None}
    return query("""WITH s AS (
          SELECT d.escenario_id, d.pais, d.region, d.costo_diario, d.valoracion,
                 (d.costo_diario<=e.presupuesto_max AND d.valoracion>=e.valoracion_min) AS cumple
          FROM datos_escenario d JOIN escenarios e ON e.id=d.escenario_id
          WHERE d.escenario_id IN ('base',%(var)s) AND (%(region)s::text IS NULL OR d.region=%(region)s))
        SELECT b.pais, b.region, b.costo_diario::float AS costo_base, v.costo_diario::float AS costo_var,
               b.valoracion::float AS val_base, v.valoracion::float AS val_var,
               b.cumple AS cumple_base, v.cumple AS cumple_var,
               CASE WHEN NOT b.cumple AND v.cumple THEN 'Entra' WHEN b.cumple AND NOT v.cumple THEN 'Sale'
                    WHEN b.cumple THEN 'Se mantiene' ELSE 'Sin cambio (no cumple)' END AS efecto,
               (b.costo_diario<>v.costo_diario OR b.valoracion<>v.valoracion) AS dato_modificado
        FROM s b JOIN s v ON v.pais=b.pais AND v.escenario_id=%(var)s AND b.escenario_id='base'
        ORDER BY (b.cumple<>v.cumple) DESC, b.pais""", q)
