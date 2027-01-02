"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Logo from "@/components/Logo";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(mode: "in" | "up") {
    setLoading(true);
    setError("");
    setInfo("");
    const supabase = createClient();
    const { error, data } =
      mode === "in"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });
    setLoading(false);
    if (error) return setError(error.message);
    if (mode === "up" && !data.session) {
      return setInfo("Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesion.");
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <div className="login">
      <Logo size={64} />
      <h1>Bienvenido a Brin</h1>
      <p className="muted">Entra para llevar tu contabilidad al dia.</p>
      <div className="card">
        <input type="email" placeholder="Correo" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input type="password" placeholder="Contrasena (min. 6)" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button disabled={loading} onClick={() => submit("in")}>Entrar</button>
        <button disabled={loading} className="secondary" onClick={() => submit("up")}>Crear cuenta</button>
        {error && <p className="error">{error}</p>}
        {info && <p>{info}</p>}
      </div>
    </div>
  );
}
