-- Regras que não podem ficar só na tela.
-- Cada função roda numa transação do Postgres.

create function barbershop_timezone()
returns text
language sql
stable
as $$
  select timezone from barbershop where id = 1;
$$;

create function schedule_fits(p_starts timestamptz, p_ends timestamptz)
returns boolean
language plpgsql
stable
as $$
declare
  v_tz text;
  v_start_local timestamp;
  v_end_local timestamp;
  v_weekday int;
  v_open time;
  v_close time;
  v_is_open boolean;
begin
  if p_ends <= p_starts then
    return false;
  end if;

  v_tz := barbershop_timezone();
  if v_tz is null then
    return false;
  end if;

  v_start_local := p_starts at time zone v_tz;
  v_end_local := p_ends at time zone v_tz;

  if v_start_local::date <> v_end_local::date then
    return false;
  end if;

  v_weekday := extract(dow from v_start_local)::int;

  select is_open, opens_at, closes_at
    into v_is_open, v_open, v_close
  from business_hours
  where weekday = v_weekday;

  if coalesce(v_is_open, false) = false then
    return false;
  end if;

  if v_start_local::time < v_open or v_end_local::time > v_close then
    return false;
  end if;

  if exists (
    select 1
    from breaks b
    where b.weekday = v_weekday
      and v_start_local::time < b.ends_at
      and v_end_local::time > b.starts_at
  ) then
    return false;
  end if;

  if exists (
    select 1
    from blocks b
    where tstzrange(b.starts_at, b.ends_at, '[)') && tstzrange(p_starts, p_ends, '[)')
  ) then
    return false;
  end if;

  return true;
end;
$$;

create function upsert_client(p_name text, p_phone text)
returns uuid
language plpgsql
as $$
declare
  v_id uuid;
begin
  insert into clients (name, phone_display)
  values (p_name, p_phone)
  on conflict (phone_normalized) do update
    set deleted_at = null
  returning id into v_id;

  return v_id;
end;
$$;

create function list_public_services()
returns table (
  id uuid,
  name text,
  description text,
  price_cents integer,
  duration_minutes integer
)
language sql
stable
as $$
  select s.id, s.name, s.description, s.price_cents, s.duration_minutes
  from services s
  where s.available
  order by s.name;
$$;

create function list_public_slots(p_service_ids uuid[], p_day date)
returns table (starts_at timestamptz)
language plpgsql
stable
as $$
declare
  v_tz text;
  v_step int;
  v_min_advance int;
  v_max_days int;
  v_duration int;
  v_count int;
  v_open time;
  v_close time;
  v_is_open boolean;
  v_open_min int;
  v_close_min int;
  v_cursor int;
  v_slot timestamptz;
  v_slot_end timestamptz;
begin
  if p_service_ids is null or cardinality(p_service_ids) = 0 then
    raise exception 'Selecione ao menos um serviço.';
  end if;

  v_tz := barbershop_timezone();
  if v_tz is null then
    raise exception 'Configure a barbearia antes de agendar.';
  end if;

  select slot_step_minutes, min_advance_minutes, max_advance_days
    into v_step, v_min_advance, v_max_days
  from booking_settings
  where id = 1;

  select count(*), coalesce(sum(s.duration_minutes), 0)
    into v_count, v_duration
  from unnest(p_service_ids) as picked (id)
  join services s on s.id = picked.id and s.available;

  if v_count <> cardinality(p_service_ids) then
    raise exception 'Há serviço indisponível ou inexistente na seleção.';
  end if;

  select is_open, opens_at, closes_at
    into v_is_open, v_open, v_close
  from business_hours
  where weekday = extract(dow from p_day)::int;

  if coalesce(v_is_open, false) = false then
    return;
  end if;

  v_open_min := extract(hour from v_open)::int * 60 + extract(minute from v_open)::int;
  v_close_min := extract(hour from v_close)::int * 60 + extract(minute from v_close)::int;
  v_cursor := v_open_min + ((v_step - (v_open_min % v_step)) % v_step);

  while v_cursor + v_duration <= v_close_min loop
    v_slot := (p_day + make_interval(mins => v_cursor)) at time zone v_tz;
    v_slot_end := v_slot + make_interval(mins => v_duration);

    if v_slot >= now() + make_interval(mins => v_min_advance)
       and v_slot <= now() + make_interval(days => v_max_days)
       and schedule_fits(v_slot, v_slot_end)
       and not exists (
         select 1
         from appointments a
         where a.status <> 'cancelled'
           and tstzrange(a.starts_at, a.ends_at, '[)') && tstzrange(v_slot, v_slot_end, '[)')
       )
    then
      starts_at := v_slot;
      return next;
    end if;

    v_cursor := v_cursor + v_step;
  end loop;
end;
$$;

create function insert_booking(
  p_client_id uuid,
  p_service_ids uuid[],
  p_starts_at timestamptz,
  p_source appointment_source,
  p_is_exception boolean,
  p_require_available boolean,
  p_created_by uuid
)
returns uuid
language plpgsql
as $$
declare
  v_picked record;
  v_count int := 0;
  v_duration int := 0;
  v_ends timestamptz;
  v_appointment_id uuid;
  v_position int := 0;
begin
  if p_service_ids is null or cardinality(p_service_ids) = 0 then
    raise exception 'Selecione ao menos um serviço.';
  end if;

  for v_picked in
    select s.id, s.name, s.price_cents, s.duration_minutes
    from unnest(p_service_ids) with ordinality as picked (id, position)
    join services s
      on s.id = picked.id
     and (p_require_available = false or s.available)
    order by picked.position
  loop
    v_count := v_count + 1;
    v_duration := v_duration + v_picked.duration_minutes;
  end loop;

  if v_count <> cardinality(p_service_ids) then
    if p_require_available then
      raise exception 'Há serviço indisponível ou inexistente na seleção.';
    end if;
    raise exception 'Serviço não encontrado.';
  end if;

  v_ends := p_starts_at + make_interval(mins => v_duration);

  insert into appointments (
    client_id, starts_at, ends_at, status, source, is_exception, created_by
  ) values (
    p_client_id, p_starts_at, v_ends, 'confirmed', p_source, p_is_exception, p_created_by
  )
  returning id into v_appointment_id;

  for v_picked in
    select s.id, s.name, s.price_cents, s.duration_minutes
    from unnest(p_service_ids) with ordinality as picked (id, position)
    join services s on s.id = picked.id
    order by picked.position
  loop
    v_position := v_position + 1;
    insert into appointment_services (
      appointment_id,
      service_id,
      name_snapshot,
      price_cents_snapshot,
      duration_minutes_snapshot,
      position
    ) values (
      v_appointment_id,
      v_picked.id,
      v_picked.name,
      v_picked.price_cents,
      v_picked.duration_minutes,
      v_position
    );
  end loop;

  return v_appointment_id;
exception
  when exclusion_violation then
    raise exception 'Esse horário não está mais disponível.'
      using errcode = 'P0001';
end;
$$;

create function assert_public_window(p_starts timestamptz, p_ends timestamptz)
returns void
language plpgsql
as $$
declare
  v_step int;
  v_min_advance int;
  v_max_days int;
  v_local timestamp;
begin
  select slot_step_minutes, min_advance_minutes, max_advance_days
    into v_step, v_min_advance, v_max_days
  from booking_settings
  where id = 1;

  v_local := p_starts at time zone barbershop_timezone();

  if date_trunc('minute', v_local) <> v_local
     or mod(extract(minute from v_local)::int, v_step) <> 0
  then
    raise exception 'O horário precisa coincidir com a grade de % minutos.', v_step;
  end if;

  if p_starts < now() + make_interval(mins => v_min_advance)
     or p_starts > now() + make_interval(days => v_max_days)
  then
    raise exception 'Esse horário está fora do período permitido para agendamento online.';
  end if;

  if not schedule_fits(p_starts, p_ends) then
    raise exception 'Esse horário não está disponível.';
  end if;
end;
$$;

create function create_public_booking(
  p_service_ids uuid[],
  p_starts_at timestamptz,
  p_client_name text,
  p_client_phone text
)
returns uuid
language plpgsql
as $$
declare
  v_duration int;
  v_ends timestamptz;
  v_client_id uuid;
begin
  if barbershop_timezone() is null then
    raise exception 'Configure a barbearia antes de agendar.';
  end if;

  select coalesce(sum(s.duration_minutes), 0)
    into v_duration
  from unnest(p_service_ids) as picked (id)
  join services s on s.id = picked.id and s.available;

  if v_duration <= 0 then
    raise exception 'Há serviço indisponível ou inexistente na seleção.';
  end if;

  v_ends := p_starts_at + make_interval(mins => v_duration);
  perform assert_public_window(p_starts_at, v_ends);

  v_client_id := upsert_client(p_client_name, p_client_phone);

  return insert_booking(
    v_client_id,
    p_service_ids,
    p_starts_at,
    'public',
    false,
    true,
    null
  );
end;
$$;

create function create_admin_booking(
  p_client_id uuid,
  p_service_ids uuid[],
  p_starts_at timestamptz,
  p_created_by uuid default null
)
returns uuid
language plpgsql
as $$
declare
  v_duration int;
  v_ends timestamptz;
begin
  perform 1 from clients where id = p_client_id and deleted_at is null;
  if not found then
    raise exception 'Cliente não encontrado.';
  end if;

  select coalesce(sum(s.duration_minutes), 0)
    into v_duration
  from unnest(p_service_ids) as picked (id)
  join services s on s.id = picked.id;

  v_ends := p_starts_at + make_interval(mins => v_duration);

  return insert_booking(
    p_client_id,
    p_service_ids,
    p_starts_at,
    'admin',
    not schedule_fits(p_starts_at, v_ends),
    false,
    p_created_by
  );
end;
$$;

create function cancel_admin_booking(p_appointment_id uuid)
returns void
language plpgsql
as $$
declare
  v_status appointment_status;
begin
  select status
    into v_status
  from appointments
  where id = p_appointment_id
  for update;

  if not found then
    raise exception 'Agendamento não encontrado.';
  end if;

  if v_status = 'cancelled' then
    raise exception 'Agendamento já está cancelado.';
  end if;

  update appointments
  set status = 'cancelled',
      cancelled_at = now()
  where id = p_appointment_id;
end;
$$;

create function update_admin_booking(
  p_appointment_id uuid,
  p_client_id uuid,
  p_service_ids uuid[],
  p_starts_at timestamptz,
  p_created_by uuid default null
)
returns void
language plpgsql
as $$
declare
  v_status appointment_status;
  v_line record;
  v_index int;
  v_count int;
  v_match uuid;
  v_service record;
  v_line_ids uuid[];
  v_duration int;
  v_ends timestamptz;
  v_new_id uuid;
begin
  if p_service_ids is null or cardinality(p_service_ids) = 0 then
    raise exception 'Selecione ao menos um serviço.';
  end if;

  v_count := cardinality(p_service_ids);

  select status
    into v_status
  from appointments
  where id = p_appointment_id
  for update;

  if not found then
    raise exception 'Agendamento não encontrado.';
  end if;

  if v_status <> 'confirmed' then
    raise exception 'Agendamento cancelado não pode ser editado.';
  end if;

  perform 1 from clients where id = p_client_id and deleted_at is null;
  if not found then
    raise exception 'Cliente não encontrado.';
  end if;

  select array_agg(null::uuid order by g)
    into v_line_ids
  from generate_series(1, v_count) as g;

  for v_line in
    select s.id, s.service_id
    from appointment_services s
    where s.appointment_id = p_appointment_id
      and coalesce((
        select sum(l.quantity)
        from credit_ledger l
        where l.appointment_service_id = s.id
      ), 0) < 0
    order by s.position
  loop
    v_match := null;
    for v_index in 1..v_count loop
      if v_line_ids[v_index] is null and p_service_ids[v_index] = v_line.service_id then
        v_line_ids[v_index] := v_line.id;
        v_match := v_line.id;
        exit;
      end if;
    end loop;

    if v_match is null then
      raise exception 'Não é possível remover ou trocar um serviço que já teve crédito consumido.';
    end if;
  end loop;

  for v_index in 1..v_count loop
    if v_line_ids[v_index] is not null then
      continue;
    end if;

    select s.id
      into v_match
    from appointment_services s
    where s.appointment_id = p_appointment_id
      and s.service_id = p_service_ids[v_index]
      and (s.id = any(v_line_ids)) is not true
    order by s.position
    limit 1;

    if v_match is not null then
      v_line_ids[v_index] := v_match;
    end if;
  end loop;

  delete from appointment_services
  where appointment_id = p_appointment_id
    and (id = any(v_line_ids)) is not true;

  update appointment_services
  set position = position + 10000
  where appointment_id = p_appointment_id;

  for v_index in 1..v_count loop
    if v_line_ids[v_index] is not null then
      continue;
    end if;

    select id, name, price_cents, duration_minutes
      into v_service
    from services
    where id = p_service_ids[v_index];

    if not found then
      raise exception 'Serviço não encontrado.';
    end if;

    insert into appointment_services (
      appointment_id,
      service_id,
      name_snapshot,
      price_cents_snapshot,
      duration_minutes_snapshot,
      position
    ) values (
      p_appointment_id,
      v_service.id,
      v_service.name,
      v_service.price_cents,
      v_service.duration_minutes,
      20000 + v_index
    )
    returning id into v_new_id;

    v_line_ids[v_index] := v_new_id;
  end loop;

  for v_index in 1..v_count loop
    update appointment_services
    set position = v_index
    where id = v_line_ids[v_index];
  end loop;

  select coalesce(sum(duration_minutes_snapshot), 0)
    into v_duration
  from appointment_services
  where appointment_id = p_appointment_id;

  v_ends := p_starts_at + make_interval(mins => v_duration);

  update appointments
  set client_id = p_client_id,
      starts_at = p_starts_at,
      ends_at = v_ends,
      is_exception = not schedule_fits(p_starts_at, v_ends),
      created_by = coalesce(p_created_by, created_by)
  where id = p_appointment_id;
exception
  when exclusion_violation then
    raise exception 'Esse horário não está mais disponível.'
      using errcode = 'P0001';
end;
$$;

create function sell_package(
  p_client_id uuid,
  p_package_model_id uuid,
  p_price_paid_cents integer,
  p_created_by uuid default null,
  p_validity_days integer default null,
  p_set_validity boolean default false
)
returns uuid
language plpgsql
as $$
declare
  v_model record;
  v_item record;
  v_purchase_id uuid;
  v_validity integer;
begin
  perform 1 from clients where id = p_client_id and deleted_at is null;
  if not found then
    raise exception 'Cliente não encontrado.';
  end if;

  if p_price_paid_cents < 0 then
    raise exception 'O valor pago não pode ser negativo.';
  end if;

  select id, name, available, validity_days
    into v_model
  from package_models
  where id = p_package_model_id
  for update;

  if not found or v_model.available = false then
    raise exception 'Pacote indisponível.';
  end if;

  if p_set_validity then
    v_validity := p_validity_days;
  else
    v_validity := v_model.validity_days;
  end if;

  insert into package_purchases (
    client_id,
    package_model_id,
    model_name_snapshot,
    price_paid_cents,
    validity_days,
    created_by
  ) values (
    p_client_id,
    v_model.id,
    v_model.name,
    p_price_paid_cents,
    v_validity,
    p_created_by
  )
  returning id into v_purchase_id;

  for v_item in
    select i.service_id, i.credit_quantity, s.name
    from package_model_items i
    join services s on s.id = i.service_id
    where i.package_model_id = v_model.id
  loop
    insert into credit_ledger (
      purchase_id,
      service_id,
      service_name_snapshot,
      movement_type,
      quantity,
      created_by
    ) values (
      v_purchase_id,
      v_item.service_id,
      v_item.name,
      'grant',
      v_item.credit_quantity,
      p_created_by
    );
  end loop;

  return v_purchase_id;
end;
$$;

create function grant_credits(
  p_client_id uuid,
  p_service_id uuid,
  p_quantity integer,
  p_validity_days integer default null,
  p_reason text default null,
  p_created_by uuid default null
)
returns uuid
language plpgsql
as $$
declare
  v_service_name text;
  v_purchase_id uuid;
begin
  perform 1 from clients where id = p_client_id and deleted_at is null;
  if not found then
    raise exception 'Cliente não encontrado.';
  end if;

  if p_quantity <= 0 then
    raise exception 'A quantidade de créditos precisa ser maior que zero.';
  end if;

  select name into v_service_name from services where id = p_service_id;
  if not found then
    raise exception 'Serviço não encontrado.';
  end if;

  insert into package_purchases (
    client_id,
    model_name_snapshot,
    price_paid_cents,
    validity_days,
    created_by
  ) values (
    p_client_id,
    'Concessão manual',
    0,
    p_validity_days,
    p_created_by
  )
  returning id into v_purchase_id;

  insert into credit_ledger (
    purchase_id,
    service_id,
    service_name_snapshot,
    movement_type,
    quantity,
    reason,
    created_by
  ) values (
    v_purchase_id,
    p_service_id,
    v_service_name,
    'grant',
    p_quantity,
    p_reason,
    p_created_by
  );

  return v_purchase_id;
end;
$$;

create function consume_credits(
  p_appointment_service_id uuid,
  p_created_by uuid default null
)
returns uuid
language plpgsql
as $$
declare
  v_client_id uuid;
  v_status appointment_status;
  v_service_id uuid;
  v_service_name text;
  v_appointment_id uuid;
  v_net integer;
  v_purchase record;
  v_chosen uuid;
  v_expired boolean := false;
begin
  select a.id, a.client_id, a.status, s.service_id, s.name_snapshot
    into v_appointment_id, v_client_id, v_status, v_service_id, v_service_name
  from appointment_services s
  join appointments a on a.id = s.appointment_id
  where s.id = p_appointment_service_id
  for update of a;

  if not found then
    raise exception 'Serviço do agendamento não encontrado.';
  end if;

  if v_status <> 'confirmed' then
    raise exception 'Não é possível consumir crédito de um agendamento cancelado.';
  end if;

  select coalesce(sum(quantity), 0)
    into v_net
  from credit_ledger
  where appointment_service_id = p_appointment_service_id;

  if v_net < 0 then
    raise exception 'Este serviço já teve o crédito consumido.';
  end if;

  perform id
  from package_purchases
  where client_id = v_client_id
  for update;

  for v_purchase in
    select
      p.id,
      p.validity_days,
      p.validity_ends_at,
      coalesce(sum(l.quantity), 0) as balance
    from package_purchases p
    join credit_ledger l
      on l.purchase_id = p.id
     and l.service_id = v_service_id
    where p.client_id = v_client_id
    group by p.id
    having coalesce(sum(l.quantity), 0) > 0
    order by
      case
        when p.validity_ends_at is not null then 0
        when p.validity_days is not null then 1
        else 2
      end,
      p.validity_ends_at asc nulls last,
      p.purchased_at asc
  loop
    if v_purchase.validity_ends_at is not null and v_purchase.validity_ends_at < now() then
      v_expired := true;
      continue;
    end if;

    v_chosen := v_purchase.id;
    exit;
  end loop;

  if v_chosen is null then
    if v_expired then
      raise exception 'Os créditos deste serviço estão vencidos.';
    end if;
    raise exception 'Não há créditos suficientes para este serviço.';
  end if;

  update package_purchases
  set validity_started_at = now(),
      validity_ends_at = now() + make_interval(days => validity_days)
  where id = v_chosen
    and validity_started_at is null
    and validity_days is not null;

  insert into credit_ledger (
    purchase_id,
    service_id,
    service_name_snapshot,
    movement_type,
    quantity,
    appointment_id,
    appointment_service_id,
    created_by
  ) values (
    v_chosen,
    v_service_id,
    v_service_name,
    'consume',
    -1,
    v_appointment_id,
    p_appointment_service_id,
    p_created_by
  )
  returning id into v_chosen;

  return v_chosen;
end;
$$;

create function reverse_credit_movement(
  p_ledger_id uuid,
  p_reason text default null,
  p_created_by uuid default null
)
returns uuid
language plpgsql
as $$
declare
  v_original credit_ledger%rowtype;
  v_reversed integer;
  v_new_id uuid;
begin
  select *
    into v_original
  from credit_ledger
  where id = p_ledger_id
  for update;

  if not found then
    raise exception 'Movimentação não encontrada.';
  end if;

  if v_original.movement_type <> 'consume' then
    raise exception 'Só é possível estornar um consumo.';
  end if;

  select coalesce(sum(quantity), 0)
    into v_reversed
  from credit_ledger
  where reverses_ledger_id = p_ledger_id;

  if v_reversed >= abs(v_original.quantity) then
    raise exception 'Este consumo já foi estornado.';
  end if;

  insert into credit_ledger (
    purchase_id,
    service_id,
    service_name_snapshot,
    movement_type,
    quantity,
    appointment_id,
    appointment_service_id,
    reverses_ledger_id,
    reason,
    created_by
  ) values (
    v_original.purchase_id,
    v_original.service_id,
    v_original.service_name_snapshot,
    'reversal',
    abs(v_original.quantity),
    v_original.appointment_id,
    v_original.appointment_service_id,
    v_original.id,
    p_reason,
    p_created_by
  )
  returning id into v_new_id;

  return v_new_id;
end;
$$;
