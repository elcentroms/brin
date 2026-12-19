import Link from "next/link";

export default function Nav() {
  return (
    <nav>
      <Link href="/cuentas">Cuentas</Link>
      <Link href="/asientos">Asientos</Link>
    </nav>
  );
}
