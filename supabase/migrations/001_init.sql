-- Single-user billing schema. Every row is owned by auth.uid() and protected by RLS.

create table public.settings (
  owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  supplier_name text not null default '',
  address_lines text not null default '',
  email text not null default '',
  gstin text not null default '',
  authorised_signatory text not null default '',
  default_gst_rate numeric(5,2) not null default 9,  -- applied for CGST and for SGST each
  next_invoice_no integer not null default 1,
  updated_at timestamptz not null default now()
);

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  gstin text not null default '',
  address_line1 text not null default '',
  address_line2 text not null default '',
  address_line3 text not null default '',
  address_line4 text not null default '',
  billing_address text not null default '',
  shipping_address text not null default '',
  reverse_charge_default text not null default 'No' check (reverse_charge_default in ('Yes','No')),
  notes text not null default '',
  created_at timestamptz not null default now()
);
create index companies_owner_idx on public.companies(owner_id);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  description text not null,
  hsn_code text not null default '',
  rate numeric(14,4) not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (company_id, description)
);
create index products_owner_idx on public.products(owner_id);
create index products_company_idx on public.products(company_id);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete restrict,
  invoice_no integer not null,
  invoice_date date not null default current_date,
  status text not null default 'draft' check (status in ('draft','finalized')),
  copy_label text not null default 'Original' check (copy_label in ('Original','Duplicate','Triplicate')),
  reverse_charge text not null default 'No' check (reverse_charge in ('Yes','No')),
  prepared_at text not null default '',
  removed_at text not null default '',
  transport_mode text not null default '',
  vehicle_no text not null default '',
  billing_address text not null default '',
  shipping_address text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, invoice_no)
);
create index invoices_owner_idx on public.invoices(owner_id);
create index invoices_company_idx on public.invoices(company_id);
create index invoices_date_idx on public.invoices(owner_id, invoice_date desc);

create table public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  sl_no integer not null,
  product_id uuid references public.products(id) on delete set null,
  description text not null default '',
  hsn_code text not null default '',
  rate numeric(14,4) not null default 0,   -- snapshot at time of adding
  qty numeric(16,4) not null default 0,
  unique (invoice_id, sl_no)
);
create index invoice_items_owner_idx on public.invoice_items(owner_id);
create index invoice_items_invoice_idx on public.invoice_items(invoice_id);

-- Row Level Security: owner-only on every table
do $$
declare t text;
begin
  foreach t in array array['settings','companies','products','invoices','invoice_items'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "%s_owner_all" on public.%I for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid())', t, t);
  end loop;
end $$;
