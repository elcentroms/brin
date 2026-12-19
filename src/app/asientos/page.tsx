import { createClient } from "@/lib/supabase/server";
import Nav from "@/components/Nav";
import EntryForm from "./EntryForm";

type Entry = {
  id: string;
  entry_date: string;
  description: string;
  currency: string;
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
    .select("id, entry_date, description, currency, journal_lines(debit, credit, accounts(code, name))")
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(20);
  const entries = (data ?? []) as unknown as Entry[];

  return (
    <>
      <Nav />
      <h1>Asientos</h1>
      <EntryForm accounts={accounts ?? []} />

      <h2>Ultimos asientos</h2>
      {entries.length === 0 && <p className="card">Aun no hay asientos.</p>}
      {entries.map((e) => (
        <div key={e.id} className="card">
          <div className="row">
            <strong>{e.description}</strong>
            <span>{e.entry_date}</span>
          </div>
          {e.journal_lines.map((l, i) => (
            <div key={i} className="row" style={{ fontSize: ".9rem", color: "var(--muted)" }}>
              <span>{l.accounts?.code} {l.accounts?.name}</span>
              <span>
                {Number(l.debit) > 0 ? `D ${Number(l.debit).toFixed(2)}` : `H ${Number(l.credit).toFixed(2)}`} {e.currency}
              </span>
            </div>
          ))}
        </div>
      ))}
    </>
  );
}
