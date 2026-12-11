-- Permis et pièce d'identité du conducteur (location sans chauffeur). Lecture uniquement côté serveur.
create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings (id) on delete cascade,
  kind text not null check (kind in ('permis', 'identite')),
  mime text not null check (mime in ('image/jpeg', 'image/png', 'application/pdf')),
  bytes bytea not null,
  size int not null check (size > 0 and size <= 5242880),
  created_at timestamptz not null default now(),
  unique (booking_id, kind)
);
alter table documents enable row level security;
