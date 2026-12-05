-- Invoice numbers restart every financial year (1 April - 31 March).
-- fy = starting calendar year of the FY derived from invoice_date (e.g. 27.09.2026 -> 2026, 15.02.2027 -> 2026, 01.04.2027 -> 2027).
alter table public.invoices drop constraint if exists invoices_owner_id_invoice_no_key;

alter table public.invoices
  add column if not exists fy integer generated always as (
    case when extract(month from invoice_date) >= 4
         then extract(year from invoice_date)::int
         else extract(year from invoice_date)::int - 1 end
  ) stored;

alter table public.invoices
  add constraint invoices_owner_fy_no_key unique (owner_id, fy, invoice_no);

create index if not exists invoices_fy_idx on public.invoices(owner_id, fy, invoice_no desc);
