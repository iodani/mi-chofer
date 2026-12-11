export interface BusinessMetadata {
  tagline?: string;
  description?: string;
  phone?: string;
  whatsapp?: string;
  whatsapp_prefill?: string;
  email?: string;
  coverage_area?: string;
  schedule_summary?: string;
  social?: {
    facebook?: string;
    instagram?: string;
    tiktok?: string;
  };
}

export interface PublicBusiness {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  metadata: BusinessMetadata;
}

export interface PublicService {
  id: string;
  name: string;
  description: string | null;
  duration_minutes: number;
  price_cents: number | null;
  currency: string | null;
}
