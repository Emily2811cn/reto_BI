import { useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell,
  Legend, ScatterChart, Scatter, ReferenceLine,
} from "recharts";
import { api } from "./api";

const COLOR = { ok: "#0f9d8a", no: "#9aa5b1", warn: "#e0a100", in: "#2b6fdb", out: "#d6453d" };
const fmtUsd = (n) => (n == null ? "—" : `$${Number(n).toFixed(1)}`);

function Kpi({ label, value, sub, tone, help }) {
  return (
    <div className="kpi" title={help}>
      <span className="kpi-label">{label}</span>
      <strong className={`kpi-value ${tone || ""}`}>{value ?? "—"}</strong>
      <span className="kpi-sub">{sub}</span>
    </div>
  );
}

function Card({ title, why, tip, children, className = "" }) {
  return (
    <section className={`card ${className}`}>
      <h2>{title}</h2>
      {why && <p className="why">{why}</p>}
      {tip && <p className="hint">{tip}</p>}
      {children}
    </section>
  );
}

const Empty = ({ text = "No hay países con estos filtros.", onClear }) => (
  <div className="empty"><p>{text}</p>{onClear && <button className="btn" onClick={onClear}>Quitar filtros</button>}</div>
);

export default function App() {
  const [meta, setMeta] = useState(null);
  const [esc, setEsc] = useState("base");
  const [region, setRegion] = useState("");
  const [estado, setEstado] = useState("todos");
  const [pv, setPv] = useState(null);
  const [sel, setSel] = useState(null);
  const [variante, setVariante] = useState("cambio");
  const [ayuda, setAyuda] = useState(true);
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
  const limpiarFiltros = () => { setRegion(""); setEstado("todos"); };
  const ejemplos = data.rows.filter((r) => r.cumple).slice(0, 5).map((r) => r.pais);

  if (error && !meta) return <main className="app"><p className="error">No se pudo conectar con la API: {error}</p></main>;
  if (!meta) return <main className="app"><p className="empty">Cargando datos…</p></main>;

  return (
    <main className="app">
      <header className="top">
        <div>
          <h1>¿A qué países viajar gastando poco?</h1>
          <p className="sub">Compara 30 países y descubre cuáles se ajustan a tu presupuesto y a la calidad que buscas.</p>
        </div>
        <div className="top-right">
          <span className="updated">Datos actualizados: {new Date(meta.actualizado).toLocaleString("es-EC")}</span>
          <button className="btn" onClick={() => setAyuda(!ayuda)}>{ayuda ? "Ocultar guía" : "¿Cómo se usa?"}</button>
        </div>
      </header>

      {ayuda && (
        <section className="intro">
          <h2>Guía rápida</h2>
          <ol>
            <li><b>Lee el resumen</b> de abajo: te dice cuántos países cumplen la regla.</li>
            <li><b>Mira los gráficos:</b> los puntos y barras <span className="dot ok" /> verdes cumplen la regla y los <span className="dot no" /> grises no.</li>
            <li><b>Cambia las condiciones</b> con los filtros o con «¿Y si cambio las condiciones?» para ver qué pasaría.</li>
            <li><b>Haz clic en cualquier país</b> (barra, punto o fila de la tabla) para ver su ficha.</li>
          </ol>
          <p className="small"><b>Costo diario:</b> gasto estimado por persona al día, en dólares. <b>Valoración:</b> puntaje de 1 a 5 (5 es lo mejor). <b>Regla:</b> un país cumple si cuesta lo mismo o menos que tu presupuesto <u>y</u> su valoración alcanza el mínimo.</p>
        </section>
      )}

      <section className="summary">
        {!k ? "Calculando…" : k.seleccionados === 0
          ? <>Con un presupuesto de hasta <b>${p}</b> por día y valoración mínima de <b>{v}</b>, <b>ningún país</b> cumple{region ? ` en ${region}` : ""}. Prueba subir el presupuesto o bajar la valoración en el simulador.</>
          : <>Con un presupuesto de hasta <b>${p}</b> por día y valoración mínima de <b>{v}</b>, <b>{k.seleccionados} de {k.evaluados} países</b> cumplen{region ? ` en ${region}` : ""}. Por ejemplo: <b>{ejemplos.join(", ")}</b>{k.seleccionados > 5 ? " y otros" : ""}.</>}
      </section>

      <div className="filters">
        <label>1. Elige un escenario
          <select value={esc} onChange={(e) => { setEsc(e.target.value); setPv(null); setSel(null); }}>
            {meta.escenarios.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
          </select></label>
        <label>2. Filtra por región
          <select value={region} onChange={(e) => setRegion(e.target.value)}>
            <option value="">Todas las regiones</option>
            {meta.regiones.map((r) => <option key={r}>{r}</option>)}
          </select></label>
        <label>3. Mostrar en la tabla
          <select value={estado} onChange={(e) => setEstado(e.target.value)}>
            <option value="todos">Todos los países</option><option value="cumple">Solo los que cumplen</option><option value="no">Solo los que no cumplen</option>
          </select></label>
        <button className="btn" onClick={reset}>Volver al inicio</button>
      </div>
      <p className="hint">Escenario: {escActual.descripcion}. Cada escenario es una versión distinta de los datos (no son fechas).</p>
      <div className="chips">
        <span className="chip">{escActual.nombre}</span>
        {region && <span className="chip">Región: {region} <button onClick={() => setRegion("")} aria-label="Quitar región">×</button></span>}
        {estado !== "todos" && <span className="chip">Tabla: {estado === "cumple" ? "solo los que cumplen" : "solo los que no cumplen"}</span>}
        {modificado && <span className="chip warn">Estás simulando otras condiciones</span>}
        {loading && <span className="chip">Actualizando…</span>}
      </div>
      {error && <p className="error">{error}</p>}

      <div className="kpis">
        <Kpi label="Países analizados" value={k?.evaluados} sub="en la selección actual" help="Cantidad de países que se están comparando con los filtros actuales." />
        <Kpi label="Países que cumplen" value={k?.seleccionados} sub="cuestan poco y tienen buena valoración" tone="ok" help="Cumplen las dos condiciones: costo diario dentro del presupuesto y valoración mínima." />
        <Kpi label="Porcentaje que cumple" value={k && k.cumplimiento != null ? `${k.cumplimiento}%` : "—"} sub="de los países analizados" help="Países que cumplen dividido entre países analizados." />
        <Kpi label="Costo medio por día" value={fmtUsd(k?.costo_medio)} sub="promedio de los que cumplen" help="Promedio del costo diario de los países que cumplen." />
        <Kpi label="Valoración media" value={k?.valoracion_media ?? "—"} sub="promedio de los que cumplen (1–5)" help="Promedio de la valoración de los países que cumplen." />
        <Kpi label="Diferencia con el escenario base" value={k ? `${k.variacion_vs_base > 0 ? "+" : ""}${k.variacion_vs_base}` : "—"}
             sub={`el escenario base tiene ${k?.seleccionados_base ?? "—"} que cumplen`} tone={k?.variacion_vs_base ? "warn" : ""}
             help="Cuántos países más (+) o menos (−) cumplen frente al escenario base con sus condiciones originales." />
      </div>

      <div className="grid">
        <Card title="¿Qué países están mejor valorados?" why="Cada barra es un país (los 15 mejores). Más larga = mejor valoración."
              tip="Verde: cumple la regla · Gris: no cumple · Haz clic en una barra para ver su ficha.">
          {!top.length ? <Empty onClear={limpiarFiltros} /> : (
            <ResponsiveContainer width="100%" height={380}>
              <BarChart data={top} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" domain={[0, 5]} /><YAxis type="category" dataKey="pais" width={95} interval={0} tick={{ fontSize: 12 }} />
                <Tooltip formatter={(x) => [x, "Valoración (1–5)"]} />
                <Bar dataKey="valoracion" onClick={(d) => setSel(d.pais)} cursor="pointer">
                  {top.map((r) => <Cell key={r.pais} fill={r.cumple ? COLOR.ok : COLOR.no} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>)}
        </Card>

        <Card title="¿Cuánto cuesta y qué tan bueno es cada país?" why="Cada punto es un país: más a la izquierda = más barato, más arriba = mejor valorado."
              tip="Las líneas amarillas son tus límites. Los puntos verdes, abajo a la izquierda de la esquina superior, cumplen.">
          {!rows.length ? <Empty onClear={limpiarFiltros} /> : (
            <ResponsiveContainer width="100%" height={380}>
              <ScatterChart margin={{ right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" dataKey="costo" name="Costo diario" unit=" USD" domain={[0, "dataMax + 10"]} />
                <YAxis type="number" dataKey="valoracion" name="Valoración" domain={[3.5, 5]} />
                <Tooltip cursor={{ strokeDasharray: "3 3" }} content={({ payload }) => payload?.[0] ? (
                  <div className="tip"><b>{payload[0].payload.pais}</b><br />${payload[0].payload.costo} por día · valoración {payload[0].payload.valoracion}</div>) : null} />
                <ReferenceLine x={p} stroke={COLOR.warn} strokeDasharray="4 4" />
                <ReferenceLine y={v} stroke={COLOR.warn} strokeDasharray="4 4" />
                <Legend />
                <Scatter name="Cumplen" data={rows.filter((r) => r.cumple)} fill={COLOR.ok} cursor="pointer" onClick={(d) => setSel(d.pais ?? d.payload?.pais)} />
                <Scatter name="No cumplen" data={rows.filter((r) => !r.cumple)} fill={COLOR.no} cursor="pointer" onClick={(d) => setSel(d.pais ?? d.payload?.pais)} />
              </ScatterChart>
            </ResponsiveContainer>)}
        </Card>

        <Card title="¿En qué regiones están los que cumplen?" why="Cada barra es una región: la parte verde son los países que cumplen y la gris los que no."
              tip="Haz clic en una barra para ver solo esa región. Para volver, quita el filtro de región.">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.comp}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="region" interval={0} angle={-30} textAnchor="end" height={60} tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} /><Tooltip /><Legend />
              <Bar dataKey="cumplen" name="Cumplen" stackId="a" fill={COLOR.ok} onClick={(d) => setRegion(d.region)} cursor="pointer" />
              <Bar dataKey="no_cumplen" name="No cumplen" stackId="a" fill={COLOR.no} onClick={(d) => setRegion(d.region)} cursor="pointer" />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="¿Y si cambio las condiciones?" why="Mueve las barras para probar otro presupuesto u otra valoración mínima. Tus datos originales no se modifican."
              tip="Prueba, por ejemplo, $90 y 4.2.">
          <label className="slider">Presupuesto máximo por día: <b>${p}</b>
            <input type="range" min="20" max="250" step="5" value={p} onChange={(e) => setPv({ p: +e.target.value, v })} /></label>
          <label className="slider">Valoración mínima (1 a 5): <b>{v}</b>
            <input type="range" min="3.5" max="5" step="0.1" value={v} onChange={(e) => setPv({ p, v: +e.target.value })} /></label>
          <div className="sim">
            <div><span>Cumplen con la regla original</span><strong>{k?.seleccionados_original ?? "—"}</strong></div>
            <div><span>Cumplen con tus condiciones</span><strong className="warn">{k?.seleccionados ?? "—"}</strong></div>
          </div>
          <p className="small">
            {cambios.length === 0 ? "Con estas condiciones no cambia ningún país."
              : <>Cambian: {cambios.map((r) => `${r.cumple ? "＋ entra" : "－ sale"} ${r.pais}`).join(" · ")}</>}
          </p>
          <button className="btn" onClick={() => setPv(null)} disabled={!pv}>Volver a las condiciones originales</button>
        </Card>
      </div>

      <Card title="¿Qué cambia si los datos cambian?" why="Compara el escenario base con otra versión de los datos y muestra qué países entran o salen de la lista."
            tip="Las barras de la izquierda cuentan cuántos países cumplen en cada escenario. No se suman: son versiones distintas.">
        <div className="two">
          <div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={meta.escenarios.map((e) => ({ n: e.nombre.split(" · ")[0], "Países que cumplen": e.seleccionados }))}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="n" /><YAxis allowDecimals={false} /><Tooltip />
                <Bar dataKey="Países que cumplen" fill={COLOR.in} />
              </BarChart>
            </ResponsiveContainer>
            <p className="small">Registros del proceso de limpieza (antes → después): {meta.escenarios.map((e) => `${e.nombre.split(" · ")[0]} ${e.filas_crudas}→${e.filas_limpias}`).join(" · ")}. En el Escenario 3 se eliminó un registro repetido.</p>
          </div>
          <div>
            <div className="tabs">
              {["cambio", "conservacion"].map((x) => (
                <button key={x} className={`btn ${variante === x ? "on" : ""}`} onClick={() => setVariante(x)}>
                  {x === "cambio" ? "Base frente a Escenario 2" : "Base frente a Escenario 3"}</button>))}
            </div>
            {afectados.length === 0 ? <Empty text="Ningún país cambia de decisión: el resultado se mantiene igual." /> : (
              <div className="scroll"><table><thead><tr><th>País</th><th>¿Qué pasa?</th><th>Costo por día</th><th>Valoración</th></tr></thead>
                <tbody>{afectados.map((r) => (
                  <tr key={r.pais}><td>{r.pais}</td>
                    <td><span className={`badge ${r.efecto === "Entra" ? "in" : "out"}`}>{r.efecto === "Entra" ? "Ahora cumple" : "Deja de cumplir"}</span></td>
                    <td>${r.costo_base} → ${r.costo_var}</td><td>{r.val_base} → {r.val_var}</td></tr>))}</tbody></table></div>)}
          </div>
        </div>
      </Card>

      <div className="grid">
        <Card title="Lista completa de países" className="wide" why="Aquí están todos los países con su costo, su valoración y si cumplen la regla."
              tip="Haz clic en una fila para ver la ficha del país. «Cerca del límite» significa que casi cumple (se pasa poco del presupuesto o le falta poco de valoración).">
          {!rows.length ? <Empty onClear={limpiarFiltros} /> : (
            <div className="scroll"><table>
              <thead><tr><th>País</th><th>Región</th><th>Costo por día</th><th>Valoración</th><th>Resultado</th><th>Efecto de tus cambios</th></tr></thead>
              <tbody>{rows.map((r) => (
                <tr key={r.pais} className={sel === r.pais ? "sel" : ""} onClick={() => setSel(r.pais)}>
                  <td>{r.pais}</td><td>{r.region}</td><td>${r.costo}</td><td>{r.valoracion}</td>
                  <td><span className={`badge ${r.clasificacion === "Seleccionado" ? "ok" : r.clasificacion === "Cerca del límite" ? "warn" : ""}`}>{r.clasificacion === "Seleccionado" ? "Cumple" : r.clasificacion === "Descartado" ? "No cumple" : r.clasificacion}</span></td>
                  <td>{r.cumple === r.cumple_original ? "—" : r.cumple ? "Ahora cumple" : "Deja de cumplir"}</td></tr>))}</tbody>
            </table></div>)}
        </Card>
        <Card title="Ficha del país">
          {!detalle ? <Empty text="Haz clic en un país en cualquier gráfico o en la tabla para ver aquí sus detalles." /> : (
            <div>
              <h3>{detalle.pais} <small>{detalle.region}</small></h3>
              <p>Cuesta <b>${detalle.costo}</b> por día: {detalle.costo <= p ? `${(p - detalle.costo).toFixed(0)} dólares por debajo` : `${(detalle.costo - p).toFixed(0)} dólares por encima`} de tu presupuesto.</p>
              <p>Su valoración es <b>{detalle.valoracion}</b>: {detalle.valoracion >= v ? "alcanza" : "no alcanza"} el mínimo de {v}.</p>
              <p><span className={`badge ${detalle.cumple ? "ok" : ""}`}>{detalle.cumple ? "Cumple la regla" : detalle.clasificacion === "Cerca del límite" ? "Cerca del límite" : "No cumple la regla"}</span></p>
              <button className="btn" onClick={() => setSel(null)}>Cerrar ficha</button>
            </div>)}
        </Card>
      </div>
    </main>
  );
}