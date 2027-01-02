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

function prepare(input: EntryInput) {
  const lines = input.lines.filter((l) => l.account_id && (l.debit > 0 || l.credit > 0));
  if (!input.description.trim()) return { error: "Escribe una descripcion." } as const;
  if (lines.length < 2) return { error: "Agrega al menos 2 lineas con monto." } as const;
  return {
    params: {
      p_date: input.date,
      p_description: input.description.trim(),
      p_currency: input.currency,
      p_rate: input.currency === "CUP" ? 1 : input.rate,
      p_lines: lines,
    },
  } as const;
}

function refresh() {
  revalidatePath("/");
  revalidatePath("/asientos");
  revalidatePath("/mayor", "layout");
}

export async function createEntry(input: EntryInput): Promise<{ error?: string }> {
  const p = prepare(input);
  if ("error" in p) return { error: p.error };
  const supabase = await createClient();
  const { error } = await supabase.rpc("create_entry", p.params);
  if (error) return { error: error.message };
  refresh();
  return {};
}

export async function updateEntry(id: string, input: EntryInput): Promise<{ error?: string }> {
  const p = prepare(input);
  if ("error" in p) return { error: p.error };
  const supabase = await createClient();
  const { error } = await supabase.rpc("update_entry", { p_id: id, ...p.params });
  if (error) return { error: error.message };
  refresh();
  return {};
}

export async function voidEntry(id: string, reason: string): Promise<{ error?: string }> {
  if (reason.trim().length < 3) return { error: "Escribe el motivo de la anulacion." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("void_entry", { p_id: id, p_reason: reason.trim() });
  if (error) return { error: error.message };
  refresh();
  return {};
}
