create table if not exists vehicles (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  brand text not null,
  category text not null check (category in ('van', 'berline', 'suv', 'coupe')),
  modes text[] not null check (cardinality(modes) > 0 and modes <@ array['chauffeur', 'self']),
  seats int not null,
  price_from_eur int not null,
  price_unit text not null check (price_unit in ('heure', 'jour')),
  tagline text not null,
  specs jsonb not null default '[]',
  photos text[] not null default '{}',
  model_url text,
  sequence_frames int,
  hotspots jsonb not null default '[]',
  status text not null default 'active',
  sort_order int not null
);

alter table vehicles enable row level security;

drop policy if exists "vehicules actifs lisibles par tous" on vehicles;
create policy "vehicules actifs lisibles par tous" on vehicles
  for select using (status = 'active');

-- Les rôles API de Supabase doivent pouvoir lire la table (droits par défaut resserrés sur les projets récents).
do $$
begin
  if exists (select from pg_roles where rolname = 'anon') then
    grant select on vehicles to anon, authenticated;
  end if;
end $$;
