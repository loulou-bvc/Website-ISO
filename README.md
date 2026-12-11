# NOCTIS : démo de site de location premium

Démo d'application de location de véhicules de prestige (vans VIP avec chauffeur, voitures d'exception), construite pour être présentée à un loueur. Marque, photos et modèle 3D sont **provisoires**.

- **Lot 1 :** accueil immersif, catalogue filtrable, pages produit avec visualiseur 3D, repli image, contact WhatsApp.
- **Lot 2 :** tarif lié au mode (heure avec chauffeur, jour ou sur demande sans chauffeur), réservation en ligne en étapes, devis calculé côté serveur, anti-chevauchement en base, acompte (démo ou Stripe test), permis et pièce d'identité, page de suivi privée, planning minimal pour le loueur.

Les lots suivants (admin complet, assistant IA, suivi du chauffeur) sont décrits dans le cahier des charges et `docs/superpowers/plans/`.

## Lancer en local

```bash
npm install
cp .env.example .env.local   # laisser Supabase vide pour utiliser la flotte locale
npm run dev                  # http://localhost:3000
```

| Commande | Rôle |
| --- | --- |
| `npm test` | Tests unitaires et d'intégration (Vitest ; Postgres local requis, voir plus bas) |
| `npm run e2e` | Tests de bout en bout (Playwright, mobile et ordinateur ; recrée la base `noctis_e2e`, construit puis lance le site) |
| `npm run seed:gen` | Régénère `supabase/seed.sql` depuis `src/data/fleet.ts` |
| `npm run db:migrate` | Applique les migrations manquantes puis le seed sur `DATABASE_URL` (rejouable) |
| `node scripts/gen-placeholders.mjs` | Régénère les visuels provisoires |

Les tests d'intégration créent des bases jetables sur `TEST_DATABASE_ADMIN_URL` (par défaut `postgres://postgres:postgres@localhost:5432/postgres`).

## Variables d'environnement

| Variable | Rôle |
| --- | --- |
| `DATABASE_URL` | Postgres (Supabase en production : chaîne de connexion « Transaction pooler »). Requis pour réserver. |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Lecture des véhicules via l'API Supabase, si `DATABASE_URL` est absent. Sur les projets récents, la clé `anon` s'appelle « publishable ». Sans les deux, le site lit la flotte locale. |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Numéro WhatsApp du loueur, format international (ex. `33612345678`). |
| `ADMIN_PASSWORD` | Mot de passe de l'espace loueur (`/admin/planning`). Le changer déconnecte toutes les sessions. |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Paiement Stripe. Sans eux, paiement de démonstration (aucun débit). Avec eux, la page de démo est désactivée. |

Documents du conducteur : 2 Mo maximum par fichier (les photos sont redimensionnées dans le navigateur), pour rester sous la limite de 4,5 Mo par requête des fonctions Vercel.

Les données véhicules sont mises en cache une heure : un prix modifié en base apparaît au plus tard une heure après.

## Base Supabase

1. Créer un projet sur supabase.com.
2. Pour le site (Vercel), mettre dans `DATABASE_URL` la chaîne « Transaction pooler » (port 6543). Pour les migrations, lancer `DATABASE_URL=<chaîne directe ou « Session pooler », port 5432> npm run db:migrate` (migrations dans l'ordre, une seule fois chacune, puis le seed, le tout dans une transaction verrouillée).
3. Les tables de données personnelles ont la sécurité par ligne activée sans politique publique : elles ne sont lisibles que côté serveur.

## Passer de la démo au paiement Stripe

1. Créer un compte Stripe et rester en mode test.
2. Renseigner `STRIPE_SECRET_KEY` (clé `sk_test_…`).
3. Créer un webhook vers `https://<site>/api/stripe/webhook` sur l'événement `checkout.session.completed`, et copier son secret dans `STRIPE_WEBHOOK_SECRET`.
4. Redéployer : le client est envoyé sur Stripe Checkout pour l'acompte, la réservation passe « Confirmée » à la réception du webhook.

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
