import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { fmt } from "@/lib/format";

type Row = { type: string; debit_cup: number | string; credit_cup: number | string };

export default async function Inicio() {
  const supabase = await createClient();
  const { data } = await supabase.from("trial_balance").select("type, debit_cup, credit_cup");
  const rows = (data ?? []) as unknown as Row[];

  const sum = (type: string, side: "debit_cup" | "credit_cup") =>
    rows.filter((r) => r.type === type).reduce((s, r) => s + Number(r[side]), 0);

  const activos = sum("activo", "debit_cup") - sum("activo", "credit_cup");
  const pasivos = sum("pasivo", "credit_cup") - sum("pasivo", "debit_cup");
  const patrimonio = sum("patrimonio", "credit_cup") - sum("patrimonio", "debit_cup");
  const ingresos = sum("ingreso", "credit_cup") - sum("ingreso", "debit_cup");
  const gastos = sum("gasto", "debit_cup") - sum("gasto", "credit_cup");
  const resultado = ingresos - gastos;
  const cuadra = Math.abs(activos - (pasivos + patrimonio + resultado)) < 0.005;

  if (rows.length === 0) {
    return (
      <>
        <h1>Inicio</h1>
        <div className="card">
          <p>Aun no tienes cuentas. Carga tu plan de cuentas para empezar a registrar asientos.</p>
          <Link href="/cuentas" className="btn">Ir a Cuentas</Link>
        </div>
      </>
    );
  }

  const stats = [
    { type: "activo", label: "Activos", value: activos },
    { type: "pasivo", label: "Pasivos", value: pasivos },
    { type: "patrimonio", label: "Patrimonio", value: patrimonio },
    { type: "ingreso", label: "Ingresos", value: ingresos },
    { type: "gasto", label: "Gastos", value: gastos },
  ];

  return (
    <>
      <h1>Resumen</h1>
      <div className="stats">
        {stats.map((s) => (
          <div key={s.type} className="card stat" data-type={s.type}>
            <span className="stat-label"><span className="dot" />{s.label}</span>
            <strong className="stat-value">{fmt(s.value)}<span className="stat-unit">CUP</span></strong>
          </div>
        ))}
        <div className="card stat wide">
          <span className="stat-label">Resultado del periodo</span>
          <strong className={`stat-value ${resultado >= 0 ? "pos" : "neg"}`}>
            {fmt(resultado)}<span className="stat-unit">CUP</span>
          </strong>
        </div>
      </div>

      <p>
        <span className={`pill ${cuadra ? "ok" : "bad"}`}>
          {cuadra ? "Ecuacion contable cuadrada" : "La ecuacion contable no cuadra"}
        </span>
      </p>

      <Link href="/asientos" className="btn">Registrar asiento</Link>
    </>
  );
}
