-- Negocio inicial
insert into public.businesses (id, slug, name, industry, timezone, requires_approval, min_advance_minutes, max_advance_days)
values (
  '11111111-1111-1111-1111-111111111111',
  'taxi-vip',
  'Traslados Ejecutivos VIP',
  'private_transport',
  'America/New_York',
  true,
  60,
  30
)
on conflict (id) do nothing;

-- Conductor inicial (1 solo chofer con su vehículo)
insert into public.resources (id, business_id, name, description)
values (
  '22222222-2222-2222-2222-222222222222',
  '11111111-1111-1111-1111-111111111111',
  'Conductor Ejecutivo',
  'Vehículo Sedán de Lujo · Aire Acondicionado · Wi-Fi · Puntualidad Garantizada'
)
on conflict (id) do nothing;

-- Servicios iniciales (luego podrás editarlos desde el panel)
insert into public.services (id, business_id, name, description, duration_minutes, buffer_after_minutes, price_cents, sort_order)
values
  (
    '33333333-3333-3333-3333-333333333301',
    '11111111-1111-1111-1111-111111111111',
    'Traslado Aeropuerto',
    'Recogida o llegada puntual al aeropuerto con seguimiento de vuelo y espera incluida.',
    60,
    20,
    7500,
    1
  ),
  (
    '33333333-3333-3333-3333-333333333302',
    '11111111-1111-1111-1111-111111111111',
    'Traslado Ejecutivo / Cita de Negocios',
    'Viaje punto a punto para reuniones corporativas o eventos.',
    45,
    15,
    5500,
    2
  ),
  (
    '33333333-3333-3333-3333-333333333303',
    '11111111-1111-1111-1111-111111111111',
    'Reserva por Hora (2h)',
    'Conductor a tu disposición durante 2 horas para múltiples paradas.',
    120,
    20,
    14000,
    3
  )
on conflict (id) do nothing;

-- Horario inicial: Lunes (1) a Sábado (6) de 07:00 a 21:00
insert into public.availability_rules (resource_id, day_of_week, start_time, end_time)
select '22222222-2222-2222-2222-222222222222', d, '07:00'::time, '21:00'::time
from generate_series(1, 6) as d;