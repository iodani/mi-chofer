-- 1. Agregar columna metadata JSONB a businesses para info pública editable desde /admin
alter table public.businesses
  add column if not exists metadata jsonb not null default '{}'::jsonb;

-- 2. Actualizar nombre oficial a 'Mi Chofer' y cargar metadata inicial
update public.businesses
set
  name = 'Mi Chofer',
  metadata = jsonb_build_object(
    'tagline', 'Tu conductor privado, puntual y asegurado',
    'description', 'Servicio privado de conductor dedicado para traslados al aeropuerto, citas de negocios y reservas por hora con atención personalizada.',
    'phone', '+1 305 000 0000',
    'whatsapp', '13050000000',
    'whatsapp_prefill', 'Hola, me gustaría consultar sobre una reserva de traslado con Mi Chofer.',
    'email', 'contacto@michofer.com',
    'coverage_area', 'Ciudad, Aeropuertos y Zonas Corporativas',
    'schedule_summary', 'Lunes a Sábado · 07:00 AM - 09:00 PM',
    'social', jsonb_build_object(
      'facebook', '',
      'instagram', '',
      'tiktok', ''
    )
  )
where slug = 'taxi-vip';