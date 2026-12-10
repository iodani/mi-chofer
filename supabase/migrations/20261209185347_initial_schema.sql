-- ============================================================================
-- 1. EXTENSIONES Y TIPOS ENUMERADOS
-- ============================================================================
create extension if not exists btree_gist;

create type public.user_role as enum ('client', 'owner', 'superadmin');

create type public.appointment_status as enum (
  'pending_approval',
  'confirmed',
  'rejected',
  'cancelled_by_client',
  'cancelled_by_owner',
  'completed',
  'no_show'
);

create type public.notification_channel as enum ('whatsapp', 'email', 'push', 'sms');
create type public.notification_status as enum ('pending', 'sent', 'failed');

-- ============================================================================
-- 2. UTILIDAD UPDATED_AT
-- ============================================================================
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 3. PERFILES DE USUARIO (Sincronizado con auth.users / Google)
-- ============================================================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  phone text,
  avatar_url text,
  role public.user_role not null default 'client',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger on_profiles_updated
  before update on public.profiles
  for each row execute function public.handle_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 4. NEGOCIOS (Tenants)
-- ============================================================================
create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) on delete set null,
  slug text not null unique,
  name text not null,
  industry text not null default 'private_transport',
  timezone text not null default 'America/New_York',
  requires_approval boolean not null default true,
  min_advance_minutes integer not null default 60,
  max_advance_days integer not null default 30,
  theme_config jsonb not null default '{"primaryColor": "#EA580C"}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger on_businesses_updated
  before update on public.businesses
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 5. INTEGRACIONES PRIVADAS DEL DUEÑO (Tokens Google Calendar)
-- ============================================================================
create table public.business_integrations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null unique references public.businesses(id) on delete cascade,
  google_calendar_id text default 'primary',
  google_refresh_token text,
  google_access_token text,
  google_token_expires_at timestamptz,
  whatsapp_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 6. RECURSOS (Conductor + Vehículo hoy / Barberos mañana)
-- ============================================================================
create table public.resources (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  name text not null,
  description text,
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 7. SERVICIOS
-- ============================================================================
create table public.services (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  description text,
  duration_minutes integer not null check (duration_minutes > 0),
  buffer_after_minutes integer not null default 15 check (buffer_after_minutes >= 0),
  price_cents integer,
  currency text default 'USD',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 8. DISPONIBILIDAD SEMANAL Y BLOQUEOS
-- ============================================================================
create table public.availability_rules (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid not null references public.resources(id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  is_active boolean not null default true,
  check (end_time > start_time)
);

create table public.blocked_slots (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid not null references public.resources(id) on delete cascade,
  start_at timestamptz not null,
  end_at timestamptz not null,
  reason text,
  created_at timestamptz not null default now(),
  check (end_at > start_at)
);

create index idx_blocked_slots_resource_range
  on public.blocked_slots using gist (resource_id, tstzrange(start_at, end_at, '[)'));

-- ============================================================================
-- 9. TURNOS / RESERVAS (Con restricción anticolisión)
-- ============================================================================
create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  resource_id uuid not null references public.resources(id) on delete restrict,
  service_id uuid not null references public.services(id) on delete restrict,
  client_id uuid references public.profiles(id) on delete set null,

  client_name text not null,
  client_email text,
  client_phone text not null,

  start_at timestamptz not null,
  end_at timestamptz not null,
  occupied_until timestamptz not null,

  status public.appointment_status not null default 'pending_approval',
  cancellation_reason text,
  metadata jsonb not null default '{}'::jsonb,
  google_calendar_event_id text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  check (end_at > start_at),
  check (occupied_until >= end_at),

  constraint no_overlapping_active_appointments
    exclude using gist (
      resource_id with =,
      tstzrange(start_at, occupied_until, '[)') with &&
    )
    where (status in ('pending_approval', 'confirmed'))
);

create index idx_appointments_business_start on public.appointments (business_id, start_at);
create index idx_appointments_client on public.appointments (client_id, start_at desc);

create trigger on_appointments_updated
  before update on public.appointments
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 10. HISTORIAL DE NOTIFICACIONES
-- ============================================================================
create table public.notification_logs (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments(id) on delete cascade,
  channel public.notification_channel not null,
  template_name text not null,
  recipient text not null,
  status public.notification_status not null default 'pending',
  attempts integer not null default 0,
  idempotency_key text not null unique,
  provider_message_id text,
  error_message text,
  scheduled_for timestamptz not null default now(),
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create index idx_notifications_pending on public.notification_logs (status, scheduled_for)
  where (status in ('pending', 'failed'));

-- ============================================================================
-- 11. ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.business_integrations enable row level security;
alter table public.resources enable row level security;
alter table public.services enable row level security;
alter table public.availability_rules enable row level security;
alter table public.blocked_slots enable row level security;
alter table public.appointments enable row level security;
alter table public.notification_logs enable row level security;

create policy "Public read active businesses"
  on public.businesses for select using (is_active = true);

create policy "Public read active resources"
  on public.resources for select using (is_active = true);

create policy "Public read active services"
  on public.services for select using (is_active = true);

create policy "Public read availability rules"
  on public.availability_rules for select using (is_active = true);

create policy "Users view own profile"
  on public.profiles for select using (auth.uid() = id);

create policy "Users update own profile"
  on public.profiles for update using (auth.uid() = id);

create policy "Clients view own appointments"
  on public.appointments for select using (auth.uid() = client_id);

create policy "Owners view business appointments"
  on public.appointments for select
  using (
    exists (
      select 1 from public.businesses b
      where b.id = appointments.business_id and b.owner_id = auth.uid()
    )
  );

-- ============================================================================
-- 12. REALTIME
-- ============================================================================
alter publication supabase_realtime add table public.appointments;