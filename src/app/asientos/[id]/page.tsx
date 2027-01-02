import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import EntryForm from "../EntryForm";

type Entry = {
  id: string;
  entry_date: string;
  description: string;
  currency: string;
  exchange_rate: number | string;
  status: string;
  journal_lines: { account_id: string; debit: number | string; credit: number | string }[];
};

export default async function EditarAsientoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data } = await supabase
    .from("journal_entries")
    .select("id, entry_date, description, currency, exchange_rate, status, journal_lines(account_id, debit, credit)")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const entry = data as unknown as Entry;

  const { data: accounts } = await supabase.from("accounts").select("id, code, name").order("code");

  if (entry.status !== "activo") {
    return (
      <>
        <h1>Asiento anulado</h1>
        <p className="card">Este asiento esta anulado y ya no se puede editar. Registra uno nuevo si necesitas corregirlo.</p>
        <Link href="/asientos" className="btn">Volver a asientos</Link>
      </>
    );
  }

  return (
    <>
      <h1>Editar asiento</h1>
      <EntryForm
        accounts={accounts ?? []}
        entryId={entry.id}
        initial={{
          date: entry.entry_date,
          description: entry.description,
          currency: entry.currency,
          rate: Number(entry.exchange_rate),
          lines: entry.journal_lines.map((l) => ({
            account_id: l.account_id,
            debit: Number(l.debit),
            credit: Number(l.credit),
          })),
        }}
      />
    </>
  );
}
