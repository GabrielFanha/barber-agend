-- Estrutura do Barber Agenda.
-- Roda em PostgreSQL local e, depois, no Supabase.
-- RLS e os papéis anon/authenticated entram na migração de nuvem.

create extension if not exists pgcrypto;
create extension if not exists btree_gist;

create type appointment_status as enum ('confirmed', 'cancelled');
create type appointment_source as enum ('public', 'admin');
create type credit_movement as enum ('grant', 'consume', 'reversal');

create table barbershop (
  id smallint primary key default 1 check (id = 1),
  name text not null,
  phone text,
  public_info text,
  timezone text not null default 'America/Sao_Paulo',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- user_id será o id do Supabase Auth quando o projeto for para a nuvem.
create table profiles (
  user_id uuid primary key,
  role text not null check (role = 'admin'),
  created_at timestamptz not null default now()
);

create table clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone_display text not null,
  phone_normalized text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price_cents integer not null check (price_cents >= 0),
  duration_minutes integer not null check (duration_minutes > 0),
  available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table appointments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients (id) on delete restrict,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status appointment_status not null default 'confirmed',
  source appointment_source not null,
  is_exception boolean not null default false,
  cancelled_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  constraint appointments_no_overlap
    exclude using gist (tstzrange(starts_at, ends_at, '[)') with &&)
    where (status <> 'cancelled')
);

create index appointments_active_starts_idx
  on appointments (starts_at)
  where status <> 'cancelled';

create table appointment_services (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references appointments (id) on delete restrict,
  service_id uuid not null references services (id) on delete restrict,
  name_snapshot text not null,
  price_cents_snapshot integer not null check (price_cents_snapshot >= 0),
  duration_minutes_snapshot integer not null check (duration_minutes_snapshot > 0),
  position integer not null check (position > 0),
  unique (appointment_id, position)
);

create index appointment_services_appointment_idx
  on appointment_services (appointment_id);

-- 0 = domingo, igual a extract(dow).
create table business_hours (
  weekday smallint primary key check (weekday between 0 and 6),
  is_open boolean not null default false,
  opens_at time,
  closes_at time,
  check (
    (is_open = false and opens_at is null and closes_at is null)
    or (is_open = true and opens_at is not null and closes_at is not null and closes_at > opens_at)
  )
);

create table breaks (
  id uuid primary key default gen_random_uuid(),
  weekday smallint not null check (weekday between 0 and 6),
  starts_at time not null,
  ends_at time not null,
  check (ends_at > starts_at)
);

create table blocks (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text not null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create table booking_settings (
  id smallint primary key default 1 check (id = 1),
  min_advance_minutes integer not null default 60 check (min_advance_minutes >= 0),
  max_advance_days integer not null default 30 check (max_advance_days > 0),
  slot_step_minutes integer not null default 30 check (slot_step_minutes > 0)
);

create table package_models (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  reference_price_cents integer not null check (reference_price_cents >= 0),
  available boolean not null default true,
  validity_days integer check (validity_days is null or validity_days > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table package_model_items (
  id uuid primary key default gen_random_uuid(),
  package_model_id uuid not null references package_models (id) on delete restrict,
  service_id uuid not null references services (id) on delete restrict,
  credit_quantity integer not null check (credit_quantity > 0),
  unique (package_model_id, service_id)
);

create table package_purchases (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients (id) on delete restrict,
  package_model_id uuid references package_models (id) on delete restrict,
  model_name_snapshot text,
  price_paid_cents integer not null default 0 check (price_paid_cents >= 0),
  purchased_at timestamptz not null default now(),
  validity_days integer check (validity_days is null or validity_days > 0),
  validity_started_at timestamptz,
  validity_ends_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now()
);

create index package_purchases_client_idx
  on package_purchases (client_id);

create table credit_ledger (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null references package_purchases (id) on delete restrict,
  service_id uuid not null references services (id) on delete restrict,
  service_name_snapshot text not null,
  movement_type credit_movement not null,
  quantity integer not null check (quantity <> 0),
  appointment_id uuid references appointments (id) on delete restrict,
  appointment_service_id uuid references appointment_services (id) on delete restrict,
  reverses_ledger_id uuid references credit_ledger (id) on delete restrict,
  reason text,
  created_by uuid,
  created_at timestamptz not null default now(),
  check (
    (movement_type = 'consume' and quantity < 0)
    or (movement_type in ('grant', 'reversal') and quantity > 0)
  ),
  check (
    (movement_type = 'reversal' and reverses_ledger_id is not null)
    or (movement_type <> 'reversal' and reverses_ledger_id is null)
  )
);

create index credit_ledger_purchase_idx
  on credit_ledger (purchase_id, service_id);

create index credit_ledger_line_idx
  on credit_ledger (appointment_service_id);

create view credit_balances as
select
  p.client_id,
  p.id as purchase_id,
  p.package_model_id,
  p.model_name_snapshot,
  p.purchased_at,
  p.price_paid_cents,
  p.validity_days,
  p.validity_started_at,
  p.validity_ends_at,
  l.service_id,
  max(l.service_name_snapshot) as service_name_snapshot,
  sum(l.quantity) as balance
from package_purchases p
join credit_ledger l on l.purchase_id = p.id
group by
  p.id,
  l.service_id;

create view service_usage as
select
  sv.id as service_id,
  sv.name,
  count(s.id) filter (where a.status = 'confirmed') as times_booked
from services sv
left join appointment_services s on s.service_id = sv.id
left join appointments a on a.id = s.appointment_id
group by sv.id;

create function touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger barbershop_touch
before update on barbershop
for each row execute function touch_updated_at();

create trigger clients_touch
before update on clients
for each row execute function touch_updated_at();

create trigger services_touch
before update on services
for each row execute function touch_updated_at();

create trigger appointments_touch
before update on appointments
for each row execute function touch_updated_at();

create trigger package_models_touch
before update on package_models
for each row execute function touch_updated_at();

create function clients_prepare()
returns trigger
language plpgsql
as $$
begin
  new.name := trim(new.name);
  if new.name = '' then
    raise exception 'Informe o nome do cliente.';
  end if;

  new.phone_normalized := regexp_replace(coalesce(new.phone_display, ''), '\D', '', 'g');
  if char_length(new.phone_normalized) < 10 or char_length(new.phone_normalized) > 13 then
    raise exception 'Telefone inválido.';
  end if;

  return new;
end;
$$;

create trigger clients_prepare_trigger
before insert or update of name, phone_display, phone_normalized on clients
for each row execute function clients_prepare();

create function reject_appointment_delete()
returns trigger
language plpgsql
as $$
begin
  raise exception 'Agendamento não pode ser excluído. Use o cancelamento.';
end;
$$;

create trigger appointments_no_delete
before delete on appointments
for each row execute function reject_appointment_delete();

create function reject_snapshot_change()
returns trigger
language plpgsql
as $$
begin
  if new.service_id is distinct from old.service_id
     or new.name_snapshot is distinct from old.name_snapshot
     or new.price_cents_snapshot is distinct from old.price_cents_snapshot
     or new.duration_minutes_snapshot is distinct from old.duration_minutes_snapshot
     or new.appointment_id is distinct from old.appointment_id
  then
    raise exception 'Preço, duração e serviço gravados na reserva não podem ser alterados.';
  end if;

  return new;
end;
$$;

create trigger appointment_services_snapshot
before update on appointment_services
for each row execute function reject_snapshot_change();

create function reject_ledger_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'Movimentação de crédito não pode ser alterada nem apagada.';
end;
$$;

create trigger credit_ledger_immutable
before update or delete on credit_ledger
for each row execute function reject_ledger_mutation();
