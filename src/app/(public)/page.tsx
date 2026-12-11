import { createClient } from "@/lib/supabase/server";
import { getBusinessScheduleStatus } from "@/features/availability/engine";
import type {
  BusinessMetadata,
  PublicBusiness,
  PublicService,
} from "@/features/business/types";
import { PublicHeader } from "@/components/blocks/public-header";
import { HeroBlock } from "@/components/blocks/hero-block";
import { AboutUsBlock } from "@/components/blocks/about-us-block";
import { ServicesBlock } from "@/components/blocks/services-block";
import { GalleryBlock } from "@/components/blocks/gallery-block";
import { WhyUsBlock } from "@/components/blocks/why-us-block";
import { TestimonialsBlock } from "@/components/blocks/testimonials-block";
import { WorkflowBlock } from "@/components/blocks/workflow-block";
import { ContactBlock } from "@/components/blocks/contact-block";
import { FooterBlock } from "@/components/blocks/footer-block";
import { MobileBottomNav } from "@/components/blocks/mobile-bottom-nav";

export default async function PublicHomePage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isOwner = false;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();
    isOwner = profile?.role === "owner";
  }

  const { data: rawBusiness } = await supabase
    .from("businesses")
    .select("id, name, slug, timezone, metadata")
    .eq("slug", "taxi-vip")
    .single();

  const business: PublicBusiness = {
    id: rawBusiness?.id ?? "",
    name: rawBusiness?.name ?? "Mi Chofer",
    slug: rawBusiness?.slug ?? "taxi-vip",
    timezone: rawBusiness?.timezone ?? "America/New_York",
    metadata: (rawBusiness?.metadata as BusinessMetadata) ?? {},
  };

  const { data: rawServices } = await supabase
    .from("services")
    .select("id, name, description, duration_minutes, price_cents, currency")
    .eq("business_id", business.id)
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  const services: PublicService[] = rawServices ?? [];
  const scheduleStatus = await getBusinessScheduleStatus(business.slug);
  const todayRow = scheduleStatus.schedule.find((r) => r.isToday);

  return (
    <>
      <PublicHeader
        businessName={business.name}
        isLoggedIn={!!user}
        isOwner={isOwner}
      />

      <main>
        <HeroBlock isLoggedIn={!!user} />

        <AboutUsBlock business={business} isLoggedIn={!!user} />

        <ServicesBlock services={services} isLoggedIn={!!user} />

        <GalleryBlock />

        <WhyUsBlock />

        <TestimonialsBlock />

        <WorkflowBlock />

        <ContactBlock
          businessName={business.name}
          metadata={business.metadata}
          isOpenNow={scheduleStatus.isOpenNow}
          todayHoursLabel={todayRow?.hoursLabel ?? "Consultar"}
          todayShortLabel={todayRow?.shortLabel ?? "Hoy"}
        />
      </main>

      <FooterBlock businessName={business.name} metadata={business.metadata} />

      <MobileBottomNav isLoggedIn={!!user} />
    </>
  );
}
