# NOCTIS : passation du projet

@AGENTS.md

Site de démonstration pour un loueur de véhicules de prestige (vans VIP avec chauffeur, voitures d'exception). Loup le construit pour le montrer à son ami loueur : si la démo lui plaît, il l'achète, puis on l'adapte à sa vraie flotte et à son image de marque. L'ami découvre le MVP final une fois prêt ; Loup fait lui-même la recette, et une recette indépendante (Codex) relit les branches publiées.

Spécification de référence (cahier des charges) : https://claude.ai/artifact/3ocM1Ake4iWHyHeebSBwZu. Plans détaillés : `docs/superpowers/plans/`.

## Façon de travailler avec Loup

- Réponses en français, directes et classées, sans remplissage ; pas de tiret cadratin.
- Il valide le cap, puis préfère qu'on avance sans demander à chaque étape. Les décisions prises seul sont notées et listées à la fin de chaque lot avec leur coût si elles sont fausses.
- Méthode utilisée pour les lots 1 et 2 : plan écrit avant le code, TDD (test qui échoue d'abord), relecture indépendante à deux points de contrôle et en fin de lot, une seule passe de corrections.
- Textes du site en français, mobile d'abord (390 px), identité sombre et champagne.

## État au 11/12/2026

| Branche | Contenu | État |
| --- | --- | --- |
| `main` | Plan du lot 1 seulement | À mettre à jour par fusion |
| `lot-1` | Vitrine : accueil, catalogue filtrable, pages produit avec visualiseur 3D et repli image, WhatsApp | Terminé, relu |
| `lot-2` (part de `lot-1`) | Réservation de bout en bout : tarif par mode, devis serveur, anti-chevauchement en base, acompte démo ou Stripe, documents conducteur, suivi privé, planning loueur | Terminé, relu, en recette |

Rien n'est encore déployé : l'environnement de travail précédent n'avait accès ni à Supabase, ni à Stripe, ni à Vercel. Tout tourne donc en mode démo, prêt à recevoir les vraies clés.

## Lancer le projet

```bash
npm install
cp .env.example .env.local        # voir les variables dans le README
npm run db:migrate                # sur DATABASE_URL (Postgres local ou Supabase, URL directe port 5432)
npm run dev
npm test                          # Vitest, Postgres local requis (TEST_DATABASE_ADMIN_URL)
npm run e2e                       # Playwright mobile + ordinateur ; recrée la base noctis_e2e
```

Points d'attention :
- Next.js 16.5 avec `cacheComponents` : lire `node_modules/next/dist/docs/` avant d'écrire du code Next (voir AGENTS.md).
- Les tests de bout en bout utilisaient le Chrome du système (`channel: "chrome"` dans `playwright.config.ts`). Sur une machine où `npx playwright install` fonctionne, on peut revenir au Chromium de Playwright.
- `npm run seed:gen` régénère `supabase/seed.sql` depuis `src/data/fleet.ts`, qui est la seule source de la flotte. Un test échoue si le seed n'est pas à jour.

## Architecture en bref

- Données : Postgres via le driver `postgres` (`src/lib/db/client.ts`, `prepare: false`). La source véhicules se choisit dans cet ordre : Postgres, API Supabase, flotte locale (`src/lib/vehicles/source.ts`). Lecture mise en cache une heure (`src/lib/vehicles/queries.ts`).
- Réservation : `src/lib/booking/` (catalogue, schéma zod, devis `quote.ts`, dépôt `repository.ts`, traitement serveur `process.ts`). La contrainte d'exclusion `bookings_no_overlap` (migration 0004) interdit tout chevauchement des statuts `attente_paiement` et `confirmee`.
- Paiement : `src/lib/payments/` ; démo sans `STRIPE_SECRET_KEY`, Stripe Checkout et webhook `src/app/api/stripe/webhook` avec. La page de démo est désactivée dès que Stripe est configuré.
- 3D : `src/components/vehicle/` (React Three Fiber, repli image, plateau tournant piloté par le temps, défilement tactile conservé sur mobile).

## Prochaines étapes, par ordre

1. **Mise en ligne de test.** Créer le projet Supabase et lancer `npm run db:migrate` avec l'URL directe (port 5432). Créer le projet Vercel lié au dépôt, avec `DATABASE_URL` en « Transaction pooler » (port 6543), `NEXT_PUBLIC_WHATSAPP_NUMBER` et `ADMIN_PASSWORD`. Puis `PLAYWRIGHT_BASE_URL=<url> npm run e2e`, et un test sur un vrai iPhone.
2. **Stripe en mode test.** Clés `sk_test_…`, webhook `checkout.session.completed` vers `/api/stripe/webhook`, puis un paiement de bout en bout avec une carte de test.
3. **Éléments réels.** Modèles 3D GLB sous licence (Draco, moins de 8 Mo, points d'intérêt dans `fleet.ts`, licence dans `public/models/LICENSES.md`), photos du loueur, vidéo d'accueil (`HERO_VIDEO`). Le modèle actuel (`placeholder-car.glb`, une Ferrari d'exemple three.js) est provisoire.
4. **Lot 3 : admin complet.** Planning éditable, demandes à valider, documents consultables, gestion de la flotte et des tarifs, mode démo réinitialisable. Plus les demandes de la recette : historique client et « Réserver à nouveau », origine de la demande, saisie rapide d'un devis WhatsApp ou téléphone dans le planning.
5. **Ensuite :** assistant de réservation IA, suivi du chauffeur en direct, état des lieux et contrat, kit réseaux sociaux, parrainage simple (réduction du filleul, crédit du parrain après prestation payée, une seule attribution).

## Points reportés (petits)

- Admin : mot de passe de 12 caractères minimum, délai après un échec, déconnexion, fenêtre du planning à partir de minuit heure de Paris.
- Stripe : `SITE_URL` au lieu des en-têtes pour les URL de retour, `checkout.session.async_payment_succeeded`, nouvelle session de paiement depuis la page de suivi.
- Supabase : `btree_gist` dans le schéma `extensions`, tarifs des véhicules inactifs lisibles.
- Robustesse lot 1 : alerte si le numéro WhatsApp ou une seule clé Supabase manque en production, format des slugs, perte du contexte WebGL sur iOS, points d'intérêt cliquables à travers la carrosserie.
- Détails : squelettes de chargement des pages de suivi et de démo, nouvel essai en cas de collision de référence, « Sept véhicules » écrit en dur sur l'accueil.
- À demander au loueur : battement entre deux locations, statut réglementaire du transport avec chauffeur (VTC ou autre).
