"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type EntryInput = {
  date: string;
  description: string;
  currency: string;
  rate: number;
  lines: { account_id: string; debit: number; credit: number }[];
};

export async function createEntry(input: EntryInput): Promise<{ error?: string }> {
  const lines = input.lines.filter((l) => l.account_id && (l.debit > 0 || l.credit > 0));
  if (!input.description.trim()) return { error: "Escribe una descripcion." };
  if (lines.length < 2) return { error: "Agrega al menos 2 lineas con monto." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("create_entry", {
    p_date: input.date,
    p_description: input.description.trim(),
    p_currency: input.currency,
    p_rate: input.currency === "CUP" ? 1 : input.rate,
    p_lines: lines,
  });
  if (error) return { error: error.message };
  revalidatePath("/asientos");
  return {};
}
