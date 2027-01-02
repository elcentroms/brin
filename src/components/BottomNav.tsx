"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ICON = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const items = [
  {
    href: "/",
    label: "Inicio",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" {...ICON}>
        <path d="M3 11.5 12 4l9 7.5" />
        <path d="M5 10v10h14V10" />
      </svg>
    ),
  },
  {
    href: "/cuentas",
    label: "Cuentas",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" {...ICON}>
        <rect x="3" y="4" width="18" height="16" rx="3" />
        <path d="M3 10h18M9 10v10" />
      </svg>
    ),
  },
  {
    href: "/mayor",
    label: "Mayor",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" {...ICON}>
        <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" />
        <path d="M4 19V5M9 8h6M9 12h6" />
      </svg>
    ),
  },
  {
    href: "/asientos",
    label: "Asientos",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" {...ICON}>
        <path d="M6 3h9l4 4v14H6z" />
        <path d="M14 3v5h5M9 13h6M9 17h6" />
      </svg>
    ),
  },
  {
    href: "/resultados",
    label: "Resultados",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" {...ICON}>
        <path d="M4 20V4" />
        <path d="M4 20h16" />
        <path d="m8 15 4-4 3 3 5-6" />
      </svg>
    ),
  },
];

export default function BottomNav() {
  const pathname = usePathname();
  if (pathname.startsWith("/login")) return null;

  return (
    <nav className="bottom-nav" aria-label="Navegacion principal">
      {items.map((it) => {
        const active = it.href === "/" ? pathname === "/" : pathname.startsWith(it.href);
        return (
          <Link key={it.href} href={it.href} className={active ? "active" : ""} aria-current={active ? "page" : undefined}>
            {it.icon}
            <span>{it.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
