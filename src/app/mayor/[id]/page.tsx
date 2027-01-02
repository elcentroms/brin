import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fmt, TYPE_LABELS } from "@/lib/format";

type Line = {
  debit: number | string;
  credit: number | string;
  journal_entries: {
    entry_date: string;
    description: string;
    currency: string;
    exchange_rate: number | string;
    created_at: string;
  } | null;
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const validDate = (v?: string) => (v && DATE.test(v) ? v : "");

function presets() {
  const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Havana" }).format(new Date());
  const y = Number(hoy.slice(0, 4));
  const m = Number(hoy.slice(5, 7));
  const pad = (n: number) => String(n).padStart(2, "0");
  const lastDay = (yy: number, mm: number) => new Date(Date.UTC(yy, mm, 0)).getUTCDate();
  const pm = m === 1 ? 12 : m - 1;
  const py = m === 1 ? y - 1 : y;
  return [
    { label: "Este mes", desde: `${y}-${pad(m)}-01`, hasta: `${y}-${pad(m)}-${lastDay(y, m)}` },
    { label: "Mes pasado", desde: `${py}-${pad(pm)}-01`, hasta: `${py}-${pad(pm)}-${lastDay(py, pm)}` },
    { label: "Este año", desde: `${y}-01-01`, hasta: `${y}-12-31` },
  ];
}

export default async function MayorCuentaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ desde?: string; hasta?: string; q?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const desde = validDate(sp.desde);
  const hasta = validDate(sp.hasta);
  const q = (sp.q ?? "").trim();
  const filtrado = Boolean(desde || hasta || q);

  const supabase = await createClient();
  const { data: account } = await supabase
    .from("accounts")
    .select("id, code, name, type")
    .eq("id", id)
    .maybeSingle();
  if (!account) notFound();

  const { data } = await supabase
    .from("journal_lines")
    .select("debit, credit, journal_entries!inner(entry_date, description, currency, exchange_rate, created_at, status)")
    .eq("account_id", id)
    .eq("journal_entries.status", "activo");
  const lines = ((data ?? []) as unknown as Line[]).filter((l) => l.journal_entries);

  lines.sort((a, b) => {
    const ea = a.journal_entries!;
    const eb = b.journal_entries!;
    return ea.entry_date.localeCompare(eb.entry_date) || ea.created_at.localeCompare(eb.created_at);
  });

  const debitNature = account.type === "activo" || account.type === "gasto";
  let acumulado = 0;
  const movs = lines.map((l) => {
    const e = l.journal_entries!;
    const rate = Number(e.exchange_rate);
    const d = Number(l.debit) * rate;
    const c = Number(l.credit) * rate;
    acumulado += debitNature ? d - c : c - d;
    const orig = Number(l.debit) > 0 ? Number(l.debit) : Number(l.credit);
    return { e, d, c, saldo: acumulado, orig, rate };
  });

  const antes = desde ? movs.filter((m) => m.e.entry_date < desde) : [];
  const enRango = movs.filter(
    (m) => (!desde || m.e.entry_date >= desde) && (!hasta || m.e.entry_date <= hasta)
  );
  const saldoInicial = antes.length ? antes[antes.length - 1].saldo : 0;
  const saldoFinal = enRango.length ? enRango[enRango.length - 1].saldo : saldoInicial;
  const mostrados = q
    ? enRango.filter((m) => m.e.description.toLowerCase().includes(q.toLowerCase()))
    : enRango;
  const totalD = mostrados.reduce((s, m) => s + m.d, 0);
  const totalC = mostrados.reduce((s, m) => s + m.c, 0);

  const base = `/mayor/${id}`;
  const link = (desdeP: string, hastaP: string) => `${base}?desde=${desdeP}&hasta=${hastaP}`;

  return (
    <>
      <p><Link href="/mayor">Volver al libro mayor</Link></p>
      <h1>{account.code} {account.name}</h1>
      <p className="muted" style={{ marginTop: -8 }}>{TYPE_LABELS[account.type]}</p>

      <div className="card acct stat" data-type={account.type}>
        <span className="stat-label">{hasta || desde ? "Saldo al final del periodo" : "Saldo actual"}</span>
        <strong className="stat-value">{fmt(hasta || desde ? saldoFinal : acumulado)}<span className="stat-unit">CUP</span></strong>
        {desde && (
          <div className="row" style={{ marginTop: 10 }}>
            <span className="muted">Saldo anterior</span>
            <span>{fmt(saldoInicial)}</span>
          </div>
        )}
        <div className="row" style={{ marginTop: desde ? 4 : 10 }}>
          <span className="muted">Debe {fmt(totalD)}</span>
          <span className="muted">Haber {fmt(totalC)}</span>
        </div>
      </div>

      <h2>Filtrar</h2>
      <div className="chips">
        <Link href={base} className={`chip ${!filtrado ? "active" : ""}`}>Todo</Link>
        {presets().map((p) => (
          <Link key={p.label} href={link(p.desde, p.hasta)} className={`chip ${desde === p.desde && hasta === p.hasta ? "active" : ""}`}>
            {p.label}
          </Link>
        ))}
      </div>
      <form method="get" className="card filters">
        <div className="two">
          <div>
            <label htmlFor="desde">Desde</label>
            <input id="desde" type="date" name="desde" defaultValue={desde} />
          </div>
          <div>
            <label htmlFor="hasta">Hasta</label>
            <input id="hasta" type="date" name="hasta" defaultValue={hasta} />
          </div>
        </div>
        <label htmlFor="q">Buscar en la descripcion</label>
        <input id="q" name="q" placeholder="Ej. alquiler" defaultValue={q} />
        <button>Aplicar filtro</button>
        {filtrado && <Link href={base} className="btn secondary">Limpiar filtro</Link>}
      </form>

      <h2>Movimientos{filtrado ? ` (${mostrados.length})` : ""}</h2>
      {movs.length === 0 && (
        <div className="card">
          <p>Esta cuenta aun no tiene movimientos. Aparecerán aqui cuando registres un asiento que la use.</p>
          <Link href="/asientos" className="btn">Registrar asiento</Link>
        </div>
      )}
      {movs.length > 0 && mostrados.length === 0 && (
        <p className="card">No hay movimientos con ese filtro. Prueba con otro rango de fechas.</p>
      )}
      {mostrados.map((m, i) => (
        <div key={i} className="card">
          <div className="row">
            <strong>{m.e.description}</strong>
            <span className="muted">{m.e.entry_date}</span>
          </div>
          {m.e.currency !== "CUP" && (
            <div className="muted" style={{ fontSize: ".85rem" }}>
              {m.e.currency} {fmt(m.orig)} a tasa {m.rate}
            </div>
          )}
          <div className="row" style={{ marginTop: 8 }}>
            <span>{m.d > 0 ? `Debe ${fmt(m.d)}` : `Haber ${fmt(m.c)}`}</span>
            <span className="muted">Saldo {fmt(m.saldo)}</span>
          </div>
        </div>
      ))}
    </>
  );
}
