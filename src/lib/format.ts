const money = new Intl.NumberFormat("es", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function fmt(n: number): string {
  return money.format(n);
}

export const TYPE_LABELS: Record<string, string> = {
  activo: "Activos",
  pasivo: "Pasivos",
  patrimonio: "Patrimonio",
  ingreso: "Ingresos",
  gasto: "Gastos",
};
