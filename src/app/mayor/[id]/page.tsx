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

export default async function MayorCuentaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: account } = await supabase
    .from("accounts")
    .select("id, code, name, type")
    .eq("id", id)
    .maybeSingle();
  if (!account) notFound();

  const { data } = await supabase
    .from("journal_lines")
    .select("debit, credit, journal_entries(entry_date, description, currency, exchange_rate, created_at)")
    .eq("account_id", id);
  const lines = ((data ?? []) as unknown as Line[]).filter((l) => l.journal_entries);

  lines.sort((a, b) => {
    const ea = a.journal_entries!;
    const eb = b.journal_entries!;
    return ea.entry_date.localeCompare(eb.entry_date) || ea.created_at.localeCompare(eb.created_at);
  });

  const debitNature = account.type === "activo" || account.type === "gasto";
  let saldo = 0;
  let totalD = 0;
  let totalC = 0;
  const movs = lines.map((l) => {
    const e = l.journal_entries!;
    const rate = Number(e.exchange_rate);
    const d = Number(l.debit) * rate;
    const c = Number(l.credit) * rate;
    totalD += d;
    totalC += c;
    saldo += debitNature ? d - c : c - d;
    const orig = Number(l.debit) > 0 ? Number(l.debit) : Number(l.credit);
    return { e, d, c, saldo, orig, rate };
  });

  return (
    <>
      <p><Link href="/mayor">Volver al libro mayor</Link></p>
      <h1>{account.code} {account.name}</h1>
      <p className="muted" style={{ marginTop: -8 }}>{TYPE_LABELS[account.type]}</p>

      <div className="card acct stat" data-type={account.type}>
        <span className="stat-label">Saldo actual</span>
        <strong className="stat-value">{fmt(saldo)}<span className="stat-unit">CUP</span></strong>
        <div className="row" style={{ marginTop: 10 }}>
          <span className="muted">Debe {fmt(totalD)}</span>
          <span className="muted">Haber {fmt(totalC)}</span>
        </div>
      </div>

      <h2>Movimientos</h2>
      {movs.length === 0 && (
        <div className="card">
          <p>Esta cuenta aun no tiene movimientos. Aparecerán aqui cuando registres un asiento que la use.</p>
          <Link href="/asientos" className="btn">Registrar asiento</Link>
        </div>
      )}
      {movs.map((m, i) => (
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
