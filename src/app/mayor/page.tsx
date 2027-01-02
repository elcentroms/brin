import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { fmt, TYPE_LABELS } from "@/lib/format";

type Row = {
  account_id: string;
  code: string;
  name: string;
  type: string;
  debit_cup: number | string;
  credit_cup: number | string;
};

const TYPES = ["activo", "pasivo", "patrimonio", "ingreso", "gasto"];

export default async function MayorPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trial_balance")
    .select("account_id, code, name, type, debit_cup, credit_cup")
    .order("code");
  const rows = (data ?? []) as unknown as Row[];

  const totalDebit = rows.reduce((s, r) => s + Number(r.debit_cup), 0);
  const totalCredit = rows.reduce((s, r) => s + Number(r.credit_cup), 0);
  const cuadra = Math.abs(totalDebit - totalCredit) < 0.005;

  return (
    <>
      <h1>Libro mayor</h1>
      {error && <p className="error">{error.message}</p>}

      {rows.length === 0 && (
        <div className="card">
          <p>Aun no tienes cuentas. Crea tu plan de cuentas y cada cuenta tendra su libro mayor automaticamente.</p>
          <Link href="/cuentas" className="btn">Ir a Cuentas</Link>
        </div>
      )}

      {TYPES.map((t) => {
        const list = rows.filter((r) => r.type === t);
        if (!list.length) return null;
        const debitNature = t === "activo" || t === "gasto";
        return (
          <section key={t} data-type={t}>
            <h2><span className="dot" />{TYPE_LABELS[t]}</h2>
            {list.map((r) => {
              const d = Number(r.debit_cup);
              const c = Number(r.credit_cup);
              const saldo = debitNature ? d - c : c - d;
              return (
                <Link key={r.account_id} href={`/mayor/${r.account_id}`} className="card acct row linkcard">
                  <span style={{ display: "flex", gap: 10 }}>
                    <span className="code">{r.code}</span>
                    <span>{r.name}</span>
                  </span>
                  <strong>{fmt(saldo)}</strong>
                </Link>
              );
            })}
          </section>
        );
      })}

      {rows.length > 0 && (
        <>
          <h2>Balance de comprobacion</h2>
          <div className="card">
            <div className="row"><span className="muted">Total debe</span><strong>{fmt(totalDebit)} CUP</strong></div>
            <div className="row"><span className="muted">Total haber</span><strong>{fmt(totalCredit)} CUP</strong></div>
            <p style={{ margin: "10px 0 0" }}>
              <span className={`pill ${cuadra ? "ok" : "bad"}`}>{cuadra ? "Cuadrado" : "Descuadrado"}</span>
            </p>
          </div>
        </>
      )}
    </>
  );
}
