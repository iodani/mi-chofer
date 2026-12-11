import Link from "next/link";
import { LayoutDashboard, User } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { AuthButton } from "@/features/auth/components/auth-button";
import { Button } from "@/components/ui/button";

interface Props {
  businessName: string;
  isLoggedIn: boolean;
  isOwner: boolean;
}

export function PublicHeader({ businessName, isLoggedIn, isOwner }: Props) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
        <Link href="/" className="flex items-center gap-2.5 text-lg font-bold">
          <BrandLogo className="h-9 w-9" />
          <span className="tracking-tight text-slate-900">{businessName}</span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
          <a href="#about-us" className="hover:text-orange-600">
            Nosotros
          </a>
          <a href="#services" className="hover:text-orange-600">
            Servicios
          </a>
          <a href="#gallery" className="hover:text-orange-600">
            Vehículo
          </a>
          <a href="#contact" className="hover:text-orange-600">
            Contacto
          </a>
        </nav>

        <div className="flex items-center gap-2">
          {isLoggedIn ? (
            <>
              {isOwner && (
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="hidden sm:inline-flex"
                >
                  <Link href="/admin">
                    <LayoutDashboard className="mr-1.5 h-4 w-4 text-orange-600" />
                    Panel
                  </Link>
                </Button>
              )}
              <Button asChild variant="ghost" size="sm">
                <Link href="/my-bookings">
                  <User className="mr-1.5 h-4 w-4" />
                  Mis Reservas
                </Link>
              </Button>
              <AuthButton isLoggedIn={true} />
            </>
          ) : (
            <AuthButton
              isLoggedIn={false}
              label="Ingresar"
              redirectNext="/book"
              variant="outline"
              size="sm"
            />
          )}
        </div>
      </div>
    </header>
  );
}
