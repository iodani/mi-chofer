"use client";

import Link from "next/link";
import {
  Home,
  CalendarPlus,
  Car,
  PhoneCall,
  ClipboardList,
} from "lucide-react";

interface Props {
  isLoggedIn: boolean;
}

export function MobileBottomNav({ isLoggedIn }: Props) {
  return (
    <nav
      aria-label="Navegación rápida móvil"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-4 px-2 py-1.5">
        <a
          href="#home"
          className="relative flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium text-orange-600"
        >
          <span className="absolute -top-1.5 h-0.5 w-7 rounded-full bg-orange-500" />
          <span className="flex h-8 w-10 items-center justify-center rounded-xl bg-orange-50">
            <Home className="h-4 w-4" />
          </span>
          <span>Inicio</span>
        </a>

        <a
          href="#services"
          className="flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium text-slate-500 hover:text-slate-900"
        >
          <span className="flex h-8 w-10 items-center justify-center rounded-xl">
            <Car className="h-4 w-4" />
          </span>
          <span>Servicios</span>
        </a>

        {isLoggedIn ? (
          <Link
            href="/book"
            className="flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium text-slate-500 hover:text-orange-600"
          >
            <span className="flex h-8 w-10 items-center justify-center rounded-xl">
              <CalendarPlus className="h-4 w-4" />
            </span>
            <span>Reservar</span>
          </Link>
        ) : (
          <a
            href="#workflow"
            className="flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium text-slate-500 hover:text-slate-900"
          >
            <span className="flex h-8 w-10 items-center justify-center rounded-xl">
              <CalendarPlus className="h-4 w-4" />
            </span>
            <span>Cómo va</span>
          </a>
        )}

        {isLoggedIn ? (
          <Link
            href="/my-bookings"
            className="flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium text-slate-500 hover:text-slate-900"
          >
            <span className="flex h-8 w-10 items-center justify-center rounded-xl">
              <ClipboardList className="h-4 w-4" />
            </span>
            <span>Mis Viajes</span>
          </Link>
        ) : (
          <a
            href="#contact"
            className="flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium text-slate-500 hover:text-slate-900"
          >
            <span className="flex h-8 w-10 items-center justify-center rounded-xl">
              <PhoneCall className="h-4 w-4" />
            </span>
            <span>Contacto</span>
          </a>
        )}
      </div>
    </nav>
  );
}
