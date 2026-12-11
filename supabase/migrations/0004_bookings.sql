create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null,
  email text not null,
  phone text not null,
  created_at timestamptz not null default now()
);
create unique index if not exists customers_email_key on customers (lower(email));

create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  access_token_hash text not null,
  vehicle_id uuid not null references vehicles (id),
  customer_id uuid not null references customers (id),
  -- Coordonnées figées au moment de la réservation : un autre visiteur utilisant le même e-mail ne peut pas les modifier.
  contact_first_name text not null,
  contact_last_name text not null,
  contact_email text not null,
  contact_phone text not null,
  mode text not null check (mode in ('chauffeur', 'self')),
  service_id text,
  period tstzrange not null check (not isempty(period)),
  status text not null check (status in ('demande', 'attente_paiement', 'confirmee', 'annulee', 'expiree')),
  pickup text,
  dropoff text,
  passengers int,
  total_eur int,
  deposit_eur int,
  deposit_hold_eur int,
  source text not null default 'site',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Deux réservations actives ne peuvent jamais se chevaucher sur un même véhicule.
  constraint bookings_no_overlap exclude using gist (vehicle_id with =, period with &&)
    where (status in ('attente_paiement', 'confirmee'))
);
create index if not exists bookings_period_idx on bookings using gist (period);

create table if not exists booking_extras (
  booking_id uuid not null references bookings (id) on delete cascade,
  extra_id text not null,
  qty int not null check (qty > 0),
  price_eur int not null check (price_eur >= 0),
  primary key (booking_id, extra_id)
);

create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings (id) on delete restrict,
  kind text not null check (kind in ('acompte', 'solde')),
  provider text not null check (provider in ('demo', 'stripe')),
  provider_ref text not null,
  amount_eur int not null,
  created_at timestamptz not null default now(),
  unique (booking_id, kind)
);

-- Données personnelles : aucune lecture publique (accès uniquement côté serveur).
alter table customers enable row level security;
alter table bookings enable row level security;
alter table booking_extras enable row level security;
alter table payments enable row level security;
