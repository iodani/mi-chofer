"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  CalendarPlus,
  ClipboardList,
  LayoutDashboard,
  Home,
} from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { AuthButton } from "@/features/auth/components/auth-button";
import { cn } from "@/lib/utils";

interface Props {
  businessName: string;
  isOwner: boolean;
  children: ReactNode;
}

export function AppShell({ businessName, isOwner, children }: Props) {
  const pathname = usePathname();

  const navItems = [
    { href: "/book", label: "Reservar", icon: CalendarPlus },
    { href: "/my-bookings", label: "Mis Viajes", icon: ClipboardList },
    ...(isOwner
      ? [{ href: "/admin", label: "Panel", icon: LayoutDashboard }]
      : []),
    { href: "/", label: "Inicio", icon: Home },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-24 md:pb-10">
      {/* HEADER */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-lg font-bold"
          >
            <BrandLogo className="h-8 w-8" />
            <span className="tracking-tight text-slate-900">
              {businessName}
            </span>
          </Link>

          {/* Navegación Desktop */}
          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-orange-50 text-orange-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <AuthButton isLoggedIn={true} />
        </div>
      </header>

      {/* CONTENIDO */}
      <main className="mx-auto max-w-4xl px-4 py-6 sm:py-8">{children}</main>

      {/* BOTTOM NAVIGATION BAR MÓVIL ESTILO HELIORA */}
      <nav
        aria-label="Navegación de aplicación"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden"
      >
        <div
          className={cn(
            "mx-auto grid max-w-md px-2 py-1.5",
            navItems.length === 4 ? "grid-cols-4" : "grid-cols-3"
          )}
        >
          {navItems.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-colors",
                  active
                    ? "text-orange-600"
                    : "text-slate-500 hover:text-slate-900"
                )}
              >
                {active && (
                  <span className="absolute -top-1.5 h-0.5 w-7 rounded-full bg-orange-500" />
                )}
                <span
                  className={cn(
                    "flex h-8 w-10 items-center justify-center rounded-xl",
                    active ? "bg-orange-50" : ""
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
