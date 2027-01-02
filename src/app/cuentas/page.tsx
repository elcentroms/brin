import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { TYPE_LABELS } from "@/lib/format";
import { addAccount, seedAccounts, signOut } from "./actions";

const TYPES = ["activo", "pasivo", "patrimonio", "ingreso", "gasto"] as const;

export default async function CuentasPage() {
  const supabase = await createClient();
  const { data: accounts, error } = await supabase
    .from("accounts")
    .select("id, code, name, type")
    .order("code");

  return (
    <>
      <div className="row">
        <h1>Plan de cuentas</h1>
        <form action={signOut}>
          <button className="secondary btn-inline">Salir</button>
        </form>
      </div>

      {error && <p className="error">{error.message}</p>}

      {accounts?.length === 0 && (
        <form action={seedAccounts} className="card">
          <p>Aun no tienes cuentas. Carga un plan inicial que podras editar.</p>
          <button>Cargar plan de cuentas inicial</button>
        </form>
      )}

      {TYPES.map((t) => {
        const list = accounts?.filter((a) => a.type === t) ?? [];
        if (!list.length) return null;
        return (
          <section key={t} data-type={t}>
            <h2><span className="dot" />{TYPE_LABELS[t]}</h2>
            {list.map((a) => (
              <div key={a.id} className="card acct row" style={{ justifyContent: "flex-start" }}>
                <span className="code">{a.code}</span>
                <span style={{ flex: 1 }}>{a.name}</span>
                <Link href={`/mayor/${a.id}`}>Ver mayor</Link>
              </div>
            ))}
          </section>
        );
      })}

      <h2>Nueva cuenta</h2>
      <form action={addAccount} className="card">
        <input name="code" placeholder="Codigo (ej. 1.05)" required />
        <input name="name" placeholder="Nombre" required />
        <select name="type" defaultValue="activo">
          {TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <button>Agregar cuenta</button>
      </form>
    </>
  );
}
