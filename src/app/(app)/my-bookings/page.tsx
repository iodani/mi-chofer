import Link from "next/link";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { ProfileEditor } from "@/features/profile/components/profile-editor";
import { MyBookingsView } from "@/features/booking/components/my-bookings-view";

export default async function MyBookingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: profile }, { data: business }] = await Promise.all([
    supabase
      .from("profiles")
      .select("email, full_name, phone")
      .eq("id", user!.id)
      .single(),
    supabase
      .from("businesses")
      .select("max_advance_days")
      .eq("slug", "taxi-vip")
      .single(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Mis Viajes
          </h1>
          <p className="text-sm text-slate-600">
            Gestiona tus traslados activos, historial y datos de contacto.
          </p>
        </div>

        <Button
          asChild
          size="sm"
          className="rounded-full bg-orange-600 px-4 text-white hover:bg-orange-700"
        >
          <Link href="/book">
            <Plus className="mr-1.5 h-4 w-4" />
            Nueva
          </Link>
        </Button>
      </div>

      <ProfileEditor
        email={profile?.email || user?.email || ""}
        initialName={profile?.full_name || ""}
        initialPhone={profile?.phone || ""}
      />

      <MyBookingsView maxAdvanceDays={business?.max_advance_days ?? 30} />
    </div>
  );
}
