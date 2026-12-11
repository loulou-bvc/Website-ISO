# NOCTIS : démo de site de location premium

Démo d'application de location de véhicules de prestige (vans VIP avec chauffeur, voitures d'exception), construite pour être présentée à un loueur. Marque, photos et modèle 3D sont **provisoires**.

Lot 1 livré : accueil immersif, catalogue filtrable, pages produit avec visualiseur 3D, repli image, barre de réservation et contact WhatsApp. Les lots suivants (réservation, paiement, admin, assistant IA, suivi du chauffeur) sont décrits dans le cahier des charges et `docs/superpowers/plans/`.

## Lancer en local

```bash
npm install
cp .env.example .env.local   # laisser Supabase vide pour utiliser la flotte locale
npm run dev                  # http://localhost:3000
```

| Commande | Rôle |
| --- | --- |
| `npm test` | Tests unitaires (Vitest) |
| `npm run e2e` | Tests de bout en bout (Playwright, mobile et ordinateur ; construit puis lance le site) |
| `npm run seed:gen` | Régénère `supabase/seed.sql` depuis `src/data/fleet.ts` |
| `node scripts/gen-placeholders.mjs` | Régénère les visuels provisoires |

## Variables d'environnement

| Variable | Rôle |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Base Supabase. Si l'une manque, le site lit la flotte locale `src/data/fleet.ts`. |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Numéro WhatsApp du loueur, format international (ex. `33612345678`). |

## Base Supabase

1. Créer un projet sur supabase.com.
2. Dans l'éditeur SQL, exécuter `supabase/migrations/0001_vehicles.sql`, puis `supabase/seed.sql`.
3. Renseigner l'URL et la clé `anon` du projet dans les variables ci-dessus.

La flotte n'a qu'une source : `src/data/fleet.ts`. Après une modification, lancer `npm run seed:gen` (un test vérifie que le seed est à jour).

## Déploiement Vercel

Importer le dépôt sur vercel.com, ajouter les trois variables, déployer. Puis vérifier contre l'adresse obtenue :

```bash
PLAYWRIGHT_BASE_URL=https://<adresse>.vercel.app npm run e2e
```

## Remplacer les éléments provisoires

| Élément | Où |
| --- | --- |
| Nom de marque et accroche | `src/lib/brand.ts` |
| Photos (4 par véhicule) | `public/vehicles/<slug>/1.webp` à `4.webp` (profil, trois-quarts, intérieur, détail) |
| Modèles 3D | `public/models/<slug>.glb` (Draco, moins de 8 Mo), puis `modelUrl` et `hotspots` dans `src/data/fleet.ts` ; licence dans `public/models/LICENSES.md` |
| Vidéo d'accueil | `public/hero/hero.mp4`, puis `HERO_VIDEO` dans `src/components/home/Hero.tsx` |
| Véhicules, prix, caractéristiques | `src/data/fleet.ts` |

Les points d'intérêt 3D sont exprimés dans le repère du modèle normalisé : centré, sol à y = 0, longueur selon z (avant vers -z), environ 4,5 m.
