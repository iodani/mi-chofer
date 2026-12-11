import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/shared/app-shell";

export default async function AppGroupLayout({
  children,
}: {
  children: ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const [{ data: profile }, { data: business }] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", user.id).single(),
    supabase.from("businesses").select("name").eq("slug", "taxi-vip").single(),
  ]);

  return (
    <AppShell
      businessName={business?.name || "Mi Chofer"}
      isOwner={profile?.role === "owner"}
    >
      {children}
    </AppShell>
  );
}
