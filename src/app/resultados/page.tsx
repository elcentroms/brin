import Link from "next/link";
import type { CSSProperties } from "react";
import { createClient } from "@/lib/supabase/server";
import { fmt } from "@/lib/format";

type L = {
  debit: number | string;
  credit: number | string;
  accounts: { code: string; name: string; type: string } | null;
  journal_entries: { entry_date: string; exchange_rate: number | string } | null;
};

const MES = /^\d{4}-\d{2}$/;
const cvar = (v: string) => ({ "--c": v }) as CSSProperties;

function mesActual() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Havana" }).format(new Date()).slice(0, 7);
}
function mover(k: string, delta: number) {
  const y = Number(k.slice(0, 4));
  const m = Number(k.slice(5, 7)) - 1 + delta;
  const d = new Date(Date.UTC(y, m, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}
function nombre(k: string) {
  const d = new Date(Date.UTC(Number(k.slice(0, 4)), Number(k.slice(5, 7)) - 1, 1));
  const s = d.toLocaleDateString("es", { month: "long", year: "numeric", timeZone: "UTC" });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default async function ResultadosPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string }>;
}) {
  const sp = await searchParams;
  const actual = mesActual();
  const sel = sp.mes && MES.test(sp.mes) ? sp.mes : actual;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("journal_lines")
    .select("debit, credit, accounts!inner(code, name, type), journal_entries!inner(entry_date, exchange_rate, status)")
    .in("accounts.type", ["ingreso", "gasto"])
    .eq("journal_entries.status", "activo");
  const lines = ((data ?? []) as unknown as L[]).filter((l) => l.accounts && l.journal_entries);

  const rows = lines.map((l) => {
    const type = l.accounts!.type;
    const rate = Number(l.journal_entries!.exchange_rate);
    const d = Number(l.debit);
    const c = Number(l.credit);
    return {
      mes: l.journal_entries!.entry_date.slice(0, 7),
      type,
      code: l.accounts!.code,
      name: l.accounts!.name,
      amount: (type === "ingreso" ? c - d : d - c) * rate,
    };
  });

  // Totales por mes
  const porMes = new Map<string, { ing: number; gas: number }>();
  for (const r of rows) {
    const t = porMes.get(r.mes) ?? { ing: 0, gas: 0 };
    if (r.type === "ingreso") t.ing += r.amount;
    else t.gas += r.amount;
    porMes.set(r.mes, t);
  }

  // Lista continua de meses, desde el primero con movimientos hasta el actual
  const claves = [...porMes.keys()].sort();
  const meses: string[] = [];
  if (claves.length) {
    const fin = claves[claves.length - 1] > actual ? claves[claves.length - 1] : actual;
    for (let k = claves[0]; k <= fin; k = mover(k, 1)) meses.push(k);
  }
  let acum = 0;
  const serie = meses.map((k) => {
    const t = porMes.get(k) ?? { ing: 0, gas: 0 };
    const res = t.ing - t.gas;
    acum += res;
    return { k, ing: t.ing, gas: t.gas, res, acum };
  });

  // Detalle del mes seleccionado
  const detalle = (type: string) => {
    const m = new Map<string, { code: string; name: string; amount: number }>();
    for (const r of rows.filter((x) => x.mes === sel && x.type === type)) {
      const cur = m.get(r.code) ?? { code: r.code, name: r.name, amount: 0 };
      cur.amount += r.amount;
      m.set(r.code, cur);
    }
    return [...m.values()].sort((a, b) => a.code.localeCompare(b.code));
  };
  const ingresos = detalle("ingreso");
  const gastos = detalle("gasto");
  const totIng = ingresos.reduce((s, x) => s + x.amount, 0);
  const totGas = gastos.reduce((s, x) => s + x.amount, 0);
  const resultado = totIng - totGas;
  const cls = (n: number) => (n >= 0 ? "pos" : "neg");

  return (
    <>
      <h1>Estado de resultados</h1>
      {error && <p className="error">{error.message}</p>}

      <div className="chips">
        <Link href={`/resultados?mes=${mover(sel, -1)}`} className="chip">Anterior</Link>
        <span className="chip active">{nombre(sel)}</span>
        <Link href={`/resultados?mes=${mover(sel, 1)}`} className="chip">Siguiente</Link>
        {sel !== actual && <Link href="/resultados" className="chip">Mes actual</Link>}
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}><span className="dot" style={cvar("var(--c-ingreso)")} />Ingresos</h2>
        {ingresos.length === 0 && <p className="muted">Sin ingresos este mes.</p>}
        {ingresos.map((x) => (
          <div key={x.code} className="row"><span>{x.code} {x.name}</span><span>{fmt(x.amount)}</span></div>
        ))}
        <div className="row total"><span>Total ingresos</span><span>{fmt(totIng)}</span></div>

        <h2><span className="dot" style={cvar("var(--c-gasto)")} />Gastos</h2>
        {gastos.length === 0 && <p className="muted">Sin gastos este mes.</p>}
        {gastos.map((x) => (
          <div key={x.code} className="row"><span>{x.code} {x.name}</span><span>{fmt(x.amount)}</span></div>
        ))}
        <div className="row total"><span>Total gastos</span><span>{fmt(totGas)}</span></div>
      </div>

      <div className="card stat">
        <span className="stat-label">Beneficio del mes</span>
        <strong className={`stat-value ${cls(resultado)}`}>{fmt(resultado)}<span className="stat-unit">CUP</span></strong>
      </div>

      <h2>Mes a mes</h2>
      {serie.length === 0 && (
        <div className="card">
          <p>Aun no hay ingresos ni gastos registrados. Cuando registres asientos con cuentas de ingreso o gasto, aqui veras el beneficio de cada mes.</p>
          <Link href="/asientos" className="btn">Registrar asiento</Link>
        </div>
      )}
      {[...serie].reverse().map((s) => (
        <Link key={s.k} href={`/resultados?mes=${s.k}`} className={`card linkcard ${s.k === sel ? "acct" : ""}`} style={s.k === sel ? cvar("var(--brand)") : undefined}>
          <div className="row">
            <strong>{nombre(s.k)}</strong>
            <strong className={cls(s.res)}>{fmt(s.res)}</strong>
          </div>
          <div className="row muted" style={{ fontSize: ".85rem", marginTop: 6 }}>
            <span>Ingresos {fmt(s.ing)}</span>
            <span>Gastos {fmt(s.gas)}</span>
          </div>
          <div className="row muted" style={{ fontSize: ".85rem", marginTop: 2 }}>
            <span>Acumulado a fin de mes</span>
            <span className={cls(s.acum)}>{fmt(s.acum)}</span>
          </div>
        </Link>
      ))}
    </>
  );
}
