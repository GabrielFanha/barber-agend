-- Conferência das regras críticas. Rode dentro de uma transação e desfaça no fim.
do $$
declare
  v_corte uuid;
  v_barba uuid;
  v_extra uuid;
  v_day date;
  v_sunday date;
  v_slot timestamptz;
  v_later timestamptz;
  v_appt uuid;
  v_other uuid;
  v_client uuid;
  v_name text;
  v_line uuid;
  v_barba_line uuid;
  v_balance integer;
  v_exception boolean;
  v_status appointment_status;
  v_price integer;
  v_package uuid;
  v_owner uuid;
begin
  insert into services (name, price_cents, duration_minutes, available)
  values ('Corte teste', 4500, 30, true)
  returning id into v_corte;

  insert into services (name, price_cents, duration_minutes, available)
  values ('Barba teste', 3000, 30, true)
  returning id into v_barba;

  insert into services (name, price_cents, duration_minutes, available)
  values ('Sobrancelha teste', 2000, 15, true)
  returning id into v_extra;

  select d::date into v_day
  from generate_series(current_date + 1, current_date + 20, interval '1 day') as d
  where extract(dow from d) between 1 and 6
  limit 1;

  select d::date into v_sunday
  from generate_series(current_date + 1, current_date + 20, interval '1 day') as d
  where extract(dow from d) = 0
  limit 1;

  if not exists (select 1 from list_public_slots(array[v_corte], v_sunday)) then
    null;
  else
    raise exception 'CHECK: domingo não deveria ter horário público';
  end if;

  select starts_at into v_slot
  from list_public_slots(array[v_corte, v_barba], v_day)
  order by starts_at
  limit 1;

  if v_slot is null then
    raise exception 'CHECK: nenhum horário público';
  end if;

  if mod(extract(minute from v_slot at time zone 'America/Sao_Paulo')::int, 30) <> 0 then
    raise exception 'CHECK: horário fora da grade de 30 minutos';
  end if;

  select starts_at into v_later
  from list_public_slots(array[v_corte], v_day)
  where starts_at >= v_slot + interval '2 hours'
  order by starts_at
  limit 1;

  v_appt := create_public_booking(
    array[v_corte, v_barba],
    v_slot,
    'Cliente Teste',
    '(11) 98888-7777'
  );

  begin
    perform create_public_booking(array[v_corte], v_slot, 'Outro', '11977776666');
    raise exception 'CHECK: conflito não foi bloqueado';
  exception
    when others then
      if sqlerrm not like '%não está mais disponível%' then
        raise;
      end if;
  end;

  perform create_public_booking(
    array[v_corte],
    v_later,
    'Outro Nome',
    '11 98888-7777'
  );

  select name into v_name
  from clients
  where phone_normalized = '11988887777';

  if v_name <> 'Cliente Teste' then
    raise exception 'CHECK: telefone existente trocou o nome';
  end if;

  begin
    perform create_public_booking(
      array[v_corte],
      v_later + interval '10 minutes',
      'Fora da grade',
      '11966665555'
    );
    raise exception 'CHECK: grade de 30 minutos não foi exigida';
  exception
    when others then
      if sqlerrm not like '%grade de 30 minutos%' then
        raise;
      end if;
  end;

  perform cancel_admin_booking(v_appt);

  select status into v_status from appointments where id = v_appt;
  if v_status <> 'cancelled' then
    raise exception 'CHECK: cancelamento não preservou o registro';
  end if;

  v_other := create_public_booking(array[v_corte], v_slot, 'Depois do cancelamento', '11977776666');

  select id into v_client from clients where phone_normalized = '11988887777';

  v_appt := create_admin_booking(
    v_client,
    array[v_corte],
    (v_sunday + time '10:00') at time zone 'America/Sao_Paulo'
  );

  select is_exception into v_exception from appointments where id = v_appt;
  if v_exception is not true then
    raise exception 'CHECK: horário fora do expediente não foi marcado como exceção';
  end if;

  select id into v_line
  from appointment_services
  where appointment_id = v_other and service_id = v_corte;

  insert into package_models (name, reference_price_cents, available)
  values ('Pacote teste', 15000, true)
  returning id into v_package;

  insert into package_model_items (package_model_id, service_id, credit_quantity)
  values (v_package, v_barba, 2);

  perform sell_package(
    (select id from clients where phone_normalized = '11977776666'),
    v_package,
    12000
  );

  select balance into v_balance
  from credit_balances
  where service_id = v_barba;

  if v_balance <> 2 then
    raise exception 'CHECK: venda de pacote não gerou os créditos';
  end if;

  select client_id into v_owner from appointments where id = v_other;

  perform grant_credits(v_owner, v_corte, 1, null, 'ensaio');
  perform consume_credits(v_line);

  select balance into v_balance
  from credit_balances
  where client_id = v_owner and service_id = v_corte;

  if v_balance <> 0 then
    raise exception 'CHECK: saldo de crédito incorreto';
  end if;

  begin
    perform update_admin_booking(v_other, v_client, array[v_barba], v_slot);
    raise exception 'CHECK: serviço consumido foi removido';
  exception
    when others then
      if sqlerrm not like '%já teve crédito consumido%' then
        raise;
      end if;
  end;

  perform update_admin_booking(v_other, v_client, array[v_corte, v_extra], v_slot);

  select price_cents_snapshot into v_price
  from appointment_services
  where appointment_id = v_other and service_id = v_corte;

  if v_price <> 4500 then
    raise exception 'CHECK: preço histórico foi alterado';
  end if;

  update services set price_cents = 9999 where id = v_corte;

  select price_cents_snapshot into v_price
  from appointment_services
  where appointment_id = v_other and service_id = v_corte;

  if v_price <> 4500 then
    raise exception 'CHECK: alteração do serviço mexeu na reserva';
  end if;

  begin
    update credit_ledger set quantity = 5;
    raise exception 'CHECK: livro-razão aceitou alteração';
  exception
    when others then
      if sqlerrm not like '%não pode ser alterada%' then
        raise;
      end if;
  end;
end;
$$;
