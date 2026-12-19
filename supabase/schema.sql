-- Brin: esquema contable (partida doble). Ejecutar completo en Supabase > SQL Editor.

create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  code text not null,
  name text not null,
  type text not null check (type in ('activo','pasivo','patrimonio','ingreso','gasto')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (user_id, code)
);

create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  entry_date date not null default current_date,
  description text not null,
  currency text not null default 'CUP' check (currency in ('CUP','USD','EUR','MLC')),
  exchange_rate numeric(18,6) not null default 1 check (exchange_rate > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.journal_lines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  entry_id uuid not null references public.journal_entries(id) on delete cascade,
  account_id uuid not null references public.accounts(id),
  debit numeric(18,2) not null default 0 check (debit >= 0),
  credit numeric(18,2) not null default 0 check (credit >= 0),
  check (debit = 0 or credit = 0),
  check (debit > 0 or credit > 0)
);

create index if not exists journal_lines_entry_idx on public.journal_lines(entry_id);
create index if not exists journal_lines_account_idx on public.journal_lines(account_id);

-- Seguridad: cada usuario solo ve y modifica sus propios datos.
alter table public.accounts enable row level security;
alter table public.journal_entries enable row level security;
alter table public.journal_lines enable row level security;

create policy "accounts_owner" on public.accounts
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "entries_owner" on public.journal_entries
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "lines_owner" on public.journal_lines
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Crea un asiento y valida que el debe sea igual al haber (todo o nada).
-- p_lines: [{"account_id":"...","debit":100,"credit":0}, ...]
create or replace function public.create_entry(
  p_date date,
  p_description text,
  p_currency text,
  p_rate numeric,
  p_lines jsonb
) returns uuid
language plpgsql
security invoker
as $$
declare
  v_entry uuid;
  v_debit numeric;
  v_credit numeric;
begin
  select coalesce(sum((l->>'debit')::numeric),0), coalesce(sum((l->>'credit')::numeric),0)
    into v_debit, v_credit
    from jsonb_array_elements(p_lines) l;

  if jsonb_array_length(p_lines) < 2 then
    raise exception 'El asiento necesita al menos 2 lineas';
  end if;
  if v_debit <> v_credit then
    raise exception 'Asiento descuadrado: debe % <> haber %', v_debit, v_credit;
  end if;

  insert into public.journal_entries(entry_date, description, currency, exchange_rate)
  values (p_date, p_description, p_currency, p_rate)
  returning id into v_entry;

  insert into public.journal_lines(entry_id, account_id, debit, credit)
  select v_entry, (l->>'account_id')::uuid,
         coalesce((l->>'debit')::numeric,0), coalesce((l->>'credit')::numeric,0)
  from jsonb_array_elements(p_lines) l;

  return v_entry;
end;
$$;

-- Plan de cuentas inicial editable.
create or replace function public.seed_default_accounts() returns void
language sql
security invoker
as $$
  insert into public.accounts(code, name, type) values
    ('1.01','Efectivo en caja','activo'),
    ('1.02','Banco','activo'),
    ('1.03','Cuentas por cobrar','activo'),
    ('1.04','Inventario','activo'),
    ('2.01','Cuentas por pagar','pasivo'),
    ('2.02','Prestamos por pagar','pasivo'),
    ('3.01','Capital','patrimonio'),
    ('3.02','Resultados acumulados','patrimonio'),
    ('4.01','Ingresos por ventas','ingreso'),
    ('4.02','Otros ingresos','ingreso'),
    ('5.01','Costo de ventas','gasto'),
    ('5.02','Gastos generales','gasto'),
    ('5.03','Salarios','gasto')
  on conflict (user_id, code) do nothing;
$$;

-- Balance de comprobacion (se usara en el siguiente paso).
create or replace view public.trial_balance with (security_invoker = true) as
select a.id as account_id, a.code, a.name, a.type,
       coalesce(sum(l.debit * e.exchange_rate),0)::numeric(18,2) as debit_cup,
       coalesce(sum(l.credit * e.exchange_rate),0)::numeric(18,2) as credit_cup
from public.accounts a
left join public.journal_lines l on l.account_id = a.id
left join public.journal_entries e on e.id = l.entry_id
group by a.id, a.code, a.name, a.type;
