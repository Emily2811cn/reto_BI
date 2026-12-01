import { useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell,
  Legend, ScatterChart, Scatter, ReferenceLine,
} from "recharts";
import { api } from "./api";

const COLOR = { ok: "#0f9d8a", no: "#9aa5b1", warn: "#e0a100", in: "#2b6fdb", out: "#d6453d" };
const fmtUsd = (n) => (n == null ? "—" : `$${Number(n).toFixed(1)}`);

function Kpi({ label, value, sub, tone }) {
  return (
    <div className="kpi">
      <span className="kpi-label">{label}</span>
      <strong className={`kpi-value ${tone || ""}`}>{value ?? "—"}</strong>
      <span className="kpi-sub">{sub}</span>
    </div>
  );
}

function Card({ title, why, children, className = "" }) {
  return (
    <section className={`card ${className}`}>
      <h2>{title}</h2>
      {why && <p className="why">{why}</p>}
      {children}
    </section>
  );
}

const Empty = ({ text = "Sin resultados con los filtros actuales." }) => <p className="empty">{text}</p>;

export default function App() {
  const [meta, setMeta] = useState(null);
  const [esc, setEsc] = useState("base");
  const [region, setRegion] = useState("");
  const [estado, setEstado] = useState("todos");
  const [pv, setPv] = useState(null); // null = umbrales originales del escenario
  const [sel, setSel] = useState(null);
  const [variante, setVariante] = useState("cambio");
  const [data, setData] = useState({ kpis: null, rows: [], comp: [] });
  const [cmp, setCmp] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => { api("meta").then(setMeta).catch((e) => setError(e.message)); }, []);

  const escActual = meta?.escenarios.find((e) => e.id === esc);
  const p = pv?.p ?? escActual?.presupuesto_max;
  const v = pv?.v ?? escActual?.valoracion_min;
  const modificado = !!pv && (pv.p !== escActual.presupuesto_max || pv.v !== escActual.valoracion_min);

  useEffect(() => {
    if (!meta) return;
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const a = { escenario: esc, region, presupuesto: pv?.p, valoracion: pv?.v };
        const [kpis, rows, comp] = await Promise.all([
          api("kpis", a), api("paises", a),
          api("composicion", { escenario: esc, presupuesto: pv?.p, valoracion: pv?.v }),
        ]);
        setData({ kpis, rows, comp }); setError("");
      } catch (e) { setError(e.message); } finally { setLoading(false); }
    }, 150);
    return () => clearTimeout(t);
  }, [meta, esc, region, pv]);

  useEffect(() => {
    if (!meta) return;
    api("comparacion", { variante, region }).then(setCmp).catch((e) => setError(e.message));
  }, [meta, variante, region]);

  const rows = useMemo(
    () => data.rows.filter((r) => estado === "todos" || (estado === "cumple") === r.cumple), [data.rows, estado]);
  const top = useMemo(() => [...rows].sort((a, b) => b.valoracion - a.valoracion).slice(0, 15), [rows]);
  const cambios = data.rows.filter((r) => r.cumple !== r.cumple_original);
  const afectados = cmp.filter((r) => r.efecto === "Entra" || r.efecto === "Sale");
  const detalle = data.rows.find((r) => r.pais === sel);
  const k = data.kpis;
  const reset = () => { setEsc("base"); setRegion(""); setEstado("todos"); setPv(null); setSel(null); };

  if (error && !meta) return <main className="app"><p className="error">No se pudo conectar con la API: {error}</p></main>;
  if (!meta) return <main className="app"><p className="empty">Cargando datos…</p></main>;

  return (
    <main className="app">
      <header className="top">
        <div>
          <h1>¿A qué países viajar con un presupuesto limitado?</h1>
          <p className="sub">Regla: costo diario ≤ <b>${p}</b> y valoración ≥ <b>{v}</b> · Escenario: <b>{escActual.nombre}</b></p>
        </div>
        <span className="updated">Datos actualizados: {new Date(meta.actualizado).toLocaleString("es-EC")}</span>
      </header>

      <div className="filters">
        <label>Escenario
          <select value={esc} onChange={(e) => { setEsc(e.target.value); setPv(null); setSel(null); }}>
            {meta.escenarios.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
          </select></label>
        <label>Región
          <select value={region} onChange={(e) => setRegion(e.target.value)}>
            <option value="">Todas</option>
            {meta.regiones.map((r) => <option key={r}>{r}</option>)}
          </select></label>
        <label>Estado
          <select value={estado} onChange={(e) => setEstado(e.target.value)}>
            <option value="todos">Todos</option><option value="cumple">Cumplen la regla</option><option value="no">No cumplen</option>
          </select></label>
        <button className="btn" onClick={reset}>Restablecer filtros</button>
      </div>
      <div className="chips">
        <span className="chip">{escActual.nombre}</span>
        {region && <span className="chip">Región: {region} <button onClick={() => setRegion("")}>×</button></span>}
        {estado !== "todos" && <span className="chip">Estado: {estado === "cumple" ? "cumplen" : "no cumplen"}</span>}
        {modificado && <span className="chip warn">Simulación activa</span>}
        {loading && <span className="chip">Actualizando…</span>}
      </div>
      {error && <p className="error">{error}</p>}

      <div className="kpis">
        <Kpi label="Países evaluados" value={k?.evaluados} sub="en el filtro actual" />
        <Kpi label="Seleccionados" value={k?.seleccionados} sub="cumplen ambas condiciones" tone="ok" />
        <Kpi label="Cumplimiento" value={k && k.cumplimiento != null ? `${k.cumplimiento}%` : "—"} sub="seleccionados / evaluados" />
        <Kpi label="Costo medio diario" value={fmtUsd(k?.costo_medio)} sub="solo seleccionados" />
        <Kpi label="Valoración media" value={k?.valoracion_media ?? "—"} sub="solo seleccionados (1–5)" />
        <Kpi label="Variación vs. base" value={k ? `${k.variacion_vs_base > 0 ? "+" : ""}${k.variacion_vs_base}` : "—"}
             sub={`base: ${k?.seleccionados_base ?? "—"} seleccionados`} tone={k?.variacion_vs_base ? "warn" : ""} />
      </div>

      <div className="grid">
        <Card title="Mejor valorados" why="Barras ordenadas: comparan entidades en una sola variable. Clic para ver el detalle.">
          {!top.length ? <Empty /> : (
            <ResponsiveContainer width="100%" height={380}>
              <BarChart data={top} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" domain={[0, 5]} /><YAxis type="category" dataKey="pais" width={95} interval={0} tick={{ fontSize: 12 }} />
                <Tooltip formatter={(x) => [x, "Valoración"]} />
                <Bar dataKey="valoracion" onClick={(d) => setSel(d.pais)} cursor="pointer">
                  {top.map((r) => <Cell key={r.pais} fill={r.cumple ? COLOR.ok : COLOR.no} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>)}
        </Card>

        <Card title="Costo vs. valoración" why="Dispersión: relaciona las dos variables de la regla. Las líneas son los umbrales activos.">
          {!rows.length ? <Empty /> : (
            <ResponsiveContainer width="100%" height={380}>
              <ScatterChart margin={{ right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" dataKey="costo" name="Costo diario" unit=" USD" domain={[0, "dataMax + 10"]} />
                <YAxis type="number" dataKey="valoracion" name="Valoración" domain={[3.5, 5]} />
                <Tooltip cursor={{ strokeDasharray: "3 3" }} content={({ payload }) => payload?.[0] ? (
                  <div className="tip"><b>{payload[0].payload.pais}</b><br />${payload[0].payload.costo}/día · ★ {payload[0].payload.valoracion}</div>) : null} />
                <ReferenceLine x={p} stroke={COLOR.warn} strokeDasharray="4 4" />
                <ReferenceLine y={v} stroke={COLOR.warn} strokeDasharray="4 4" />
                <Legend />
                <Scatter name="Cumplen" data={rows.filter((r) => r.cumple)} fill={COLOR.ok} cursor="pointer" onClick={(d) => setSel(d.pais ?? d.payload?.pais)} />
                <Scatter name="No cumplen" data={rows.filter((r) => !r.cumple)} fill={COLOR.no} cursor="pointer" onClick={(d) => setSel(d.pais ?? d.payload?.pais)} />
              </ScatterChart>
            </ResponsiveContainer>)}
        </Card>

        <Card title="Composición por región" why="Barras apiladas: cuántos países de cada región cumplen. Clic en una barra = drill-down a esa región; «Todas» = roll-up.">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.comp}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="region" interval={0} tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} /><Tooltip /><Legend />
              <Bar dataKey="cumplen" name="Cumplen" stackId="a" fill={COLOR.ok} onClick={(d) => setRegion(d.region)} cursor="pointer" />
              <Bar dataKey="no_cumplen" name="No cumplen" stackId="a" fill={COLOR.no} onClick={(d) => setRegion(d.region)} cursor="pointer" />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Simulador de decisiones" why="Cambia los umbrales y compara con la regla original. No modifica la base de datos.">
          <label className="slider">Presupuesto máximo: <b>${p}</b> / día
            <input type="range" min="20" max="250" step="5" value={p} onChange={(e) => setPv({ p: +e.target.value, v })} /></label>
          <label className="slider">Valoración mínima: <b>{v}</b>
            <input type="range" min="3.5" max="5" step="0.1" value={v} onChange={(e) => setPv({ p, v: +e.target.value })} /></label>
          <div className="sim">
            <div><span>Selección original</span><strong>{k?.seleccionados_original ?? "—"}</strong></div>
            <div><span>Selección simulada</span><strong className="warn">{k?.seleccionados ?? "—"}</strong></div>
          </div>
          <p className="small">
            {cambios.length === 0 ? "Sin diferencias frente a la regla original."
              : cambios.map((r) => `${r.cumple ? "＋" : "－"} ${r.pais}`).join(" · ")}
          </p>
          <button className="btn" onClick={() => setPv(null)} disabled={!pv}>Restablecer umbrales originales</button>
        </Card>
      </div>

      <Card title="Comparación de escenarios" why="Cada escenario es una variante independiente de los datos (no son períodos y no se suman).">
        <div className="two">
          <div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={meta.escenarios.map((e) => ({ n: e.nombre.split(" · ")[0], seleccionados: e.seleccionados }))}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="n" /><YAxis allowDecimals={false} /><Tooltip />
                <Bar dataKey="seleccionados" fill={COLOR.in} />
              </BarChart>
            </ResponsiveContainer>
            <p className="small">Filas del ETL (crudas → limpias): {meta.escenarios.map((e) => `${e.id} ${e.filas_crudas}→${e.filas_limpias}`).join(" · ")}</p>
          </div>
          <div>
            <div className="tabs">
              {["cambio", "conservacion"].map((x) => (
                <button key={x} className={`btn ${variante === x ? "on" : ""}`} onClick={() => setVariante(x)}>
                  {x === "cambio" ? "Base vs. Cambio" : "Base vs. Conservación"}</button>))}
            </div>
            {afectados.length === 0 ? <Empty text="Ninguna entidad cambia su clasificación: la decisión se conserva." /> : (
              <table><thead><tr><th>País</th><th>Efecto</th><th>Costo</th><th>Valoración</th></tr></thead>
                <tbody>{afectados.map((r) => (
                  <tr key={r.pais}><td>{r.pais}</td>
                    <td><span className={`badge ${r.efecto === "Entra" ? "in" : "out"}`}>{r.efecto}</span></td>
                    <td>${r.costo_base} → ${r.costo_var}</td><td>{r.val_base} → {r.val_var}</td></tr>))}</tbody></table>)}
          </div>
        </div>
      </Card>

      <div className="grid">
        <Card title="Tabla de detalle y prioridades" className="wide">
          {!rows.length ? <Empty /> : (
            <div className="scroll"><table>
              <thead><tr><th>País</th><th>Región</th><th>Costo/día</th><th>Valoración</th><th>Clasificación</th><th>vs. original</th></tr></thead>
              <tbody>{rows.map((r) => (
                <tr key={r.pais} className={sel === r.pais ? "sel" : ""} onClick={() => setSel(r.pais)}>
                  <td>{r.pais}</td><td>{r.region}</td><td>${r.costo}</td><td>{r.valoracion}</td>
                  <td><span className={`badge ${r.clasificacion === "Seleccionado" ? "ok" : r.clasificacion === "Cerca del límite" ? "warn" : ""}`}>{r.clasificacion}</span></td>
                  <td>{r.cumple === r.cumple_original ? "—" : r.cumple ? "Ahora cumple" : "Deja de cumplir"}</td></tr>))}</tbody>
            </table></div>)}
        </Card>
        <Card title="Detalle del país">
          {!detalle ? <Empty text="Selecciona un país en un gráfico o en la tabla." /> : (
            <div>
              <h3>{detalle.pais} <small>{detalle.region}</small></h3>
              <p>Costo diario: <b>${detalle.costo}</b> ({detalle.costo <= p ? `${(p - detalle.costo).toFixed(0)} USD por debajo` : `${(detalle.costo - p).toFixed(0)} USD por encima`} del presupuesto)</p>
              <p>Valoración: <b>{detalle.valoracion}</b> ({detalle.valoracion >= v ? "alcanza" : "no alcanza"} el mínimo de {v})</p>
              <p><span className={`badge ${detalle.cumple ? "ok" : ""}`}>{detalle.clasificacion}</span></p>
              <button className="btn" onClick={() => setSel(null)}>Volver a la vista general</button>
            </div>)}
        </Card>
      </div>
    </main>
  );
}
