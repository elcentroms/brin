import Link from "next/link";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";

export default function Header() {
  return (
    <header className="topbar">
      <Link href="/" className="brand" aria-label="Brin, ir al inicio">
        <Logo />
        <span>Brin</span>
      </Link>
      <ThemeToggle />
    </header>
  );
}
