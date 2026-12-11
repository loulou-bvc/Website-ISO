-- Un tarif par mode : à l'heure avec chauffeur ; à la journée ou sur demande sans chauffeur.
create table if not exists vehicle_rates (
  vehicle_id uuid not null references vehicles (id) on delete cascade,
  mode text not null check (mode in ('chauffeur', 'self')),
  unit text not null check (unit in ('heure', 'jour', 'sur_demande')),
  price_eur int check (price_eur is null or price_eur > 0),
  deposit_hold_eur int check (deposit_hold_eur is null or deposit_hold_eur >= 0),
  primary key (vehicle_id, mode),
  check ((mode = 'chauffeur' and unit = 'heure' and price_eur is not null)
      or (mode = 'self' and unit = 'jour' and price_eur is not null and deposit_hold_eur is not null)
      or (mode = 'self' and unit = 'sur_demande' and price_eur is null))
);

alter table vehicles drop column if exists modes;
alter table vehicles drop column if exists price_from_eur;
alter table vehicles drop column if exists price_unit;

alter table vehicle_rates enable row level security;
drop policy if exists "tarifs lisibles par tous" on vehicle_rates;
create policy "tarifs lisibles par tous" on vehicle_rates for select using (true);
do $$
begin
  if exists (select from pg_roles where rolname = 'anon') then
    grant select on vehicle_rates to anon, authenticated;
  end if;
end $$;
