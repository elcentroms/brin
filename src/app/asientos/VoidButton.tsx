"use client";

import { useState, useTransition } from "react";
import { voidEntry } from "./actions";

export default function VoidButton({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  if (!open) {
    return (
      <button type="button" className="secondary btn-inline" onClick={() => setOpen(true)}>
        Anular
      </button>
    );
  }

  function confirm() {
    setError("");
    start(async () => {
      const res = await voidEntry(id, reason);
      if (res.error) setError(res.error);
    });
  }

  return (
    <div style={{ width: "100%" }}>
      <input placeholder="Motivo de la anulacion" value={reason} onChange={(e) => setReason(e.target.value)} />
      {error && <p className="error">{error}</p>}
      <button type="button" disabled={pending} onClick={confirm}>Confirmar anulacion</button>
      <button type="button" className="secondary" onClick={() => setOpen(false)}>Cancelar</button>
    </div>
  );
}
