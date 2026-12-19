"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function seedAccounts() {
  const supabase = await createClient();
  await supabase.rpc("seed_default_accounts");
  revalidatePath("/cuentas");
}

export async function addAccount(formData: FormData) {
  const supabase = await createClient();
  const code = String(formData.get("code") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const type = String(formData.get("type") ?? "");
  if (!code || !name) return;
  await supabase.from("accounts").insert({ code, name, type });
  revalidatePath("/cuentas");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
