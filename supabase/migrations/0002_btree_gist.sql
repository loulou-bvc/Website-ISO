-- Nécessaire à la contrainte d'exclusion des réservations (véhicule = et période qui se chevauchent).
create extension if not exists btree_gist;
