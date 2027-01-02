import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { fmt } from "@/lib/format";
import EntryForm from "./EntryForm";
import VoidButton from "./VoidButton";

type Entry = {
  id: string;
  entry_date: string;
  description: string;
  currency: string;
  status: string;
  void_reason: string | null;
  journal_lines: {
    debit: number;
    credit: number;
    accounts: { code: string; name: string } | null;
  }[];
};

export default async function AsientosPage() {
  const supabase = await createClient();
  const { data: accounts } = await supabase
    .from("accounts")
    .select("id, code, name")
    .eq("is_active", true)
    .order("code");

  const { data } = await supabase
    .from("journal_entries")
    .select("id, entry_date, description, currency, status, void_reason, journal_lines(debit, credit, accounts(code, name))")
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(30);
  const entries = (data ?? []) as unknown as Entry[];

  return (
    <>
      <h1>Asientos</h1>
      <EntryForm accounts={accounts ?? []} />

      <h2>Ultimos asientos</h2>
      {entries.length === 0 && <p className="card">Aun no hay asientos.</p>}
      {entries.map((e) => {
        const voided = e.status === "anulado";
        return (
          <div key={e.id} className="card">
            <div className="row">
              <strong className={voided ? "struck" : ""}>{e.description}</strong>
              <span className="muted">{e.entry_date}</span>
            </div>
            {voided && (
              <p style={{ margin: "6px 0" }}>
                <span className="pill bad">Anulado</span>{" "}
                <span className="muted">{e.void_reason}</span>
              </p>
            )}
            <div className={voided ? "struck" : ""}>
              {e.journal_lines.map((l, i) => (
                <div key={i} className="row" style={{ fontSize: ".9rem", color: "var(--muted)" }}>
                  <span>{l.accounts?.code} {l.accounts?.name}</span>
                  <span>
                    {Number(l.debit) > 0 ? `D ${fmt(Number(l.debit))}` : `H ${fmt(Number(l.credit))}`} {e.currency}
                  </span>
                </div>
              ))}
            </div>
            {!voided && (
              <div className="actions">
                <Link href={`/asientos/${e.id}`} className="btn secondary btn-inline">Editar</Link>
                <VoidButton id={e.id} />
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}
