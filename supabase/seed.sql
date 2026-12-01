-- Configuração mínima para o banco local responder.
-- Horários são ponto de partida: segunda a sábado, 09:00–19:00. Domingo fechado.

insert into barbershop (id, name, timezone)
values (1, 'Minha Barbearia', 'America/Sao_Paulo')
on conflict (id) do nothing;

insert into booking_settings (id, min_advance_minutes, max_advance_days, slot_step_minutes)
values (1, 60, 30, 30)
on conflict (id) do nothing;

insert into business_hours (weekday, is_open, opens_at, closes_at)
values
  (0, false, null, null),
  (1, true, time '09:00', time '19:00'),
  (2, true, time '09:00', time '19:00'),
  (3, true, time '09:00', time '19:00'),
  (4, true, time '09:00', time '19:00'),
  (5, true, time '09:00', time '19:00'),
  (6, true, time '09:00', time '19:00')
on conflict (weekday) do nothing;
