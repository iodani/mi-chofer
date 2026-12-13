import { createClient } from "@/lib/supabase/server";
import { BookingWizard } from "@/features/booking/components/booking-wizard";
import type { PublicService } from "@/features/business/types";

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ serviceId?: string }>;
}) {
  const { serviceId } = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: profile }, { data: business }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, phone")
      .eq("id", user!.id)
      .single(),
    supabase
      .from("businesses")
      .select("id, slug, name, max_advance_days")
      .eq("slug", "taxi-vip")
      .single(),
  ]);

  const { data: services } = await supabase
    .from("services")
    .select(
      "id, name, description, duration_minutes, price_cents, currency, pricing_mode, pricing_config"
    )
    .eq("business_id", business?.id ?? "")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Reservar Traslado
        </h1>
        <p className="text-sm text-slate-600">
          Sigue los 3 pasos para apartar tu espacio con{" "}
          {business?.name || "Mi Chofer"}.
        </p>
      </div>

      <BookingWizard
        businessSlug={business?.slug || "taxi-vip"}
        businessName={business?.name || "Mi Chofer"}
        maxAdvanceDays={business?.max_advance_days ?? 30}
        services={(services as PublicService[]) ?? []}
        initialServiceId={serviceId}
        defaultName={profile?.full_name ?? ""}
        defaultPhone={profile?.phone ?? ""}
      />
    </div>
  );
}
