-- Brin paso 4: anular y editar asientos. Ejecutar completo en Supabase > SQL Editor.
-- Se puede ejecutar mas de una vez sin problema.

alter table public.journal_entries
  add column if not exists status text not null default 'activo' check (status in ('activo','anulado')),
  add column if not exists void_reason text,
  add column if not exists voided_at timestamptz,
  add column if not exists updated_at timestamptz;

-- Edita un asiento activo: reemplaza sus datos y sus lineas (todo o nada).
create or replace function public.update_entry(
  p_id uuid,
  p_date date,
  p_description text,
  p_currency text,
  p_rate numeric,
  p_lines jsonb
) returns void
language plpgsql
security invoker
as $$
declare
  v_status text;
  v_debit numeric;
  v_credit numeric;
begin
  select status into v_status from public.journal_entries where id = p_id;
  if not found then
    raise exception 'Asiento no encontrado';
  end if;
  if v_status <> 'activo' then
    raise exception 'No se puede editar un asiento anulado';
  end if;

  if jsonb_array_length(p_lines) < 2 then
    raise exception 'El asiento necesita al menos 2 lineas';
  end if;

  select coalesce(sum((l->>'debit')::numeric),0), coalesce(sum((l->>'credit')::numeric),0)
    into v_debit, v_credit
    from jsonb_array_elements(p_lines) l;
  if v_debit <> v_credit then
    raise exception 'Asiento descuadrado: debe % <> haber %', v_debit, v_credit;
  end if;

  update public.journal_entries
     set entry_date = p_date,
         description = p_description,
         currency = p_currency,
         exchange_rate = p_rate,
         updated_at = now()
   where id = p_id;

  delete from public.journal_lines where entry_id = p_id;

  insert into public.journal_lines(entry_id, account_id, debit, credit)
  select p_id, (l->>'account_id')::uuid,
         coalesce((l->>'debit')::numeric,0), coalesce((l->>'credit')::numeric,0)
  from jsonb_array_elements(p_lines) l;
end;
$$;

-- Anula un asiento: no se borra, queda marcado y deja de contar en mayores y balances.
create or replace function public.void_entry(p_id uuid, p_reason text) returns void
language plpgsql
security invoker
as $$
begin
  update public.journal_entries
     set status = 'anulado', void_reason = p_reason, voided_at = now()
   where id = p_id and status = 'activo';
  if not found then
    raise exception 'El asiento no existe o ya esta anulado';
  end if;
end;
$$;

-- El balance de comprobacion ignora los asientos anulados.
create or replace view public.trial_balance with (security_invoker = true) as
select a.id as account_id, a.code, a.name, a.type,
       coalesce(sum(x.debit * x.exchange_rate),0)::numeric(18,2) as debit_cup,
       coalesce(sum(x.credit * x.exchange_rate),0)::numeric(18,2) as credit_cup
from public.accounts a
left join (
  select l.account_id, l.debit, l.credit, e.exchange_rate
  from public.journal_lines l
  join public.journal_entries e on e.id = l.entry_id
  where e.status = 'activo'
) x on x.account_id = a.id
group by a.id, a.code, a.name, a.type;
