-- Agrega el estado 'in_progress' para viajes iniciados en la calle
alter type public.appointment_status add value if not exists 'in_progress';