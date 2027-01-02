"use client";

import { useState, useTransition } from "react";
import { createEntry } from "./actions";

type Account = { id: string; code: string; name: string };
type Line = { account_id: string; debit: string; credit: string };

const emptyLine = (): Line => ({ account_id: "", debit: "", credit: "" });
const today = () => new Date().toISOString().slice(0, 10);

export default function EntryForm({ accounts }: { accounts: Account[] }) {
  const [date, setDate] = useState(today());
  const [description, setDescription] = useState("");
  const [currency, setCurrency] = useState("CUP");
  const [rate, setRate] = useState("1");
  const [lines, setLines] = useState<Line[]>([emptyLine(), emptyLine()]);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const num = (v: string) => Number(v.replace(",", ".")) || 0;
  const totalDebit = lines.reduce((s, l) => s + num(l.debit), 0);
  const totalCredit = lines.reduce((s, l) => s + num(l.credit), 0);
  const balanced = totalDebit > 0 && Math.abs(totalDebit - totalCredit) < 0.005;

  function setLine(i: number, patch: Partial<Line>) {
    setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  }

  function submit() {
    setError("");
    start(async () => {
      const res = await createEntry({
        date,
        description,
        currency,
        rate: num(rate) || 1,
        lines: lines.map((l) => ({
          account_id: l.account_id,
          debit: num(l.debit),
          credit: num(l.credit),
        })),
      });
      if (res.error) return setError(res.error);
      setDescription("");
      setLines([emptyLine(), emptyLine()]);
    });
  }

  if (accounts.length === 0) {
    return <p className="card">Primero carga tu plan de cuentas en la pestana Cuentas.</p>;
  }

  return (
    <div className="card">
      <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      <input placeholder="Descripcion" value={description} onChange={(e) => setDescription(e.target.value)} />
      <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
        {["CUP", "USD", "EUR", "MLC"].map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
      {currency !== "CUP" && (
        <input inputMode="decimal" placeholder={`Tasa: 1 ${currency} = ? CUP`} value={rate} onChange={(e) => setRate(e.target.value)} />
      )}

      {lines.map((l, i) => (
        <div key={i} style={{ borderTop: "1px solid var(--line)", paddingTop: 8, marginTop: 4 }}>
          <select value={l.account_id} onChange={(e) => setLine(i, { account_id: e.target.value })}>
            <option value="">Cuenta...</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.code} {a.name}</option>
            ))}
          </select>
          <div className="row">
            <input inputMode="decimal" placeholder="Debe" value={l.debit} onChange={(e) => setLine(i, { debit: e.target.value, credit: "" })} />
            <input inputMode="decimal" placeholder="Haber" value={l.credit} onChange={(e) => setLine(i, { credit: e.target.value, debit: "" })} />
          </div>
        </div>
      ))}

      <button type="button" className="secondary" onClick={() => setLines([...lines, emptyLine()])}>Agregar linea</button>

      <p style={{ color: balanced ? "var(--ok)" : "var(--muted)" }}>
        Debe {totalDebit.toFixed(2)} | Haber {totalCredit.toFixed(2)} {balanced ? "- Cuadrado" : "- Descuadrado"}
      </p>
      {error && <p className="error">{error}</p>}
      <button disabled={pending || !balanced} onClick={submit}>Guardar asiento</button>
    </div>
  );
}
