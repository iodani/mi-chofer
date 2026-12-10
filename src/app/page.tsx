import { BrandLogo } from "@/components/shared/brand-logo";
import { AuthButton } from "@/features/auth/components/auth-button";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-4xl space-y-8">
        <header className="flex items-center justify-between gap-3 rounded-2xl border bg-white p-4">
          <div className="flex items-center gap-3">
            <BrandLogo className="h-10 w-10" />
            <div>
              <h1 className="text-xl font-bold text-slate-900">Mi Chofer</h1>
              <p className="text-xs text-slate-500">
                Base lista · Task 2 & Task 3
              </p>
            </div>
          </div>

          <AuthButton
            isLoggedIn={!!user}
            label="Ingresar con Google"
            redirectNext="/"
          />
        </header>

        <section className="grid items-center gap-6 rounded-2xl border bg-white p-6 md:grid-cols-2">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-slate-900">
              Ilustración Hero Oficial
            </h2>
            <p className="text-sm text-slate-600">
              {user
                ? `Sesión activa: ${user.email}`
                : "Aún no has iniciado sesión."}
            </p>
          </div>

          <img
            src="/images/hero-driver.svg"
            alt="Conductor privado junto a sedán ejecutivo"
            className="h-auto w-full rounded-xl"
          />
        </section>

        <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <img
              key={n}
              src={`/images/gallery/slide-${n}.svg`}
              alt={`Muestra ${n}`}
              className="aspect-[3/2] w-full rounded-2xl border object-cover"
            />
          ))}
        </section>
      </div>
    </main>
  );
}
