-- 1. Actualizar restricción anticolisiones para incluir 'in_progress'
alter table public.appointments
  drop constraint if exists no_overlapping_active_appointments;

alter table public.appointments
  add constraint no_overlapping_active_appointments
  exclude using gist (
    resource_id with =,
    tstzrange(start_at, occupied_until, '[)') with &&
  )
  where (status in ('pending_approval', 'confirmed', 'in_progress'));

-- 2. Columnas de origen y contabilidad en appointments
alter table public.appointments
  add column if not exists source text not null default 'web'
    check (source in ('web', 'manual_phone', 'street')),
  add column if not exists actual_miles numeric(8, 2),
  add column if not exists actual_duration_minutes integer,
  add column if not exists surcharges_cents integer not null default 0,
  add column if not exists calculated_fare_cents integer,
  add column if not exists final_fare_cents integer,
  add column if not exists is_agreed_price boolean not null default false;

create index if not exists idx_appointments_completed_reports
  on public.appointments (business_id, start_at desc)
  where (status = 'completed');

-- 3. Configuración de tarifas en services
alter table public.services
  add column if not exists pricing_mode text not null default 'fixed'
    check (pricing_mode in ('fixed', 'metered', 'metered_custom')),
  add column if not exists pricing_config jsonb not null default '{}'::jsonb;

-- 4. Crear servicio 'Traslado Estándar' como opción por defecto (sort_order = 0)
insert into public.services (
  id,
  business_id,
  name,
  description,
  duration_minutes,
  buffer_after_minutes,
  price_cents,
  sort_order,
  pricing_mode,
  pricing_config
)
values (
  '33333333-3333-3333-3333-333333333300',
  '11111111-1111-1111-1111-111111111111',
  'Traslado Estándar',
  'Viaje punto a punto calculado según distancia, tiempo de recorrido y recargos aplicables.',
  45,
  15,
  1000,
  0,
  'metered',
  '{"base_fare_cents": 1000, "per_mile_cents": 220, "per_minute_cents": 35, "multiplier": 1, "service_surcharge_cents": 0}'::jsonb
)
on conflict (id) do nothing;

-- 5. Pre-cargar pricing_config base en los 3 servicios existentes (conservando modo 'fixed' hasta que decidas editarlos en /admin)
update public.services
set
  pricing_mode = 'fixed',
  pricing_config = jsonb_build_object(
    'base_fare_cents', coalesce(price_cents, 5000),
    'per_mile_cents', 220,
    'per_minute_cents', 35,
    'multiplier', 1,
    'service_surcharge_cents', 0
  )
where id in (
  '33333333-3333-3333-3333-333333333301',
  '33333333-3333-3333-3333-333333333302',
  '33333333-3333-3333-3333-333333333303'
);