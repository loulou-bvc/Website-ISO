# Lot 2 : réservation fiable de bout en bout (plan d'implémentation)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un client réserve un véhicule en ligne (avec chauffeur à l'heure, ou sans chauffeur à la journée ou sur demande), paie un acompte en mode démo, et la réservation apparaît aussitôt dans un planning minimal lu sur la même base.

**Architecture:** La base est un Postgres accédé côté serveur par le driver `postgres` via `DATABASE_URL` : Postgres local pour le développement et les tests, chaîne de connexion Supabase en production. Paiement, emails et stockage de documents passent par des adaptateurs : mode démo quand aucune clé n'est configurée, Stripe (mode test) dès que `STRIPE_SECRET_KEY` est présent. Le prix est toujours recalculé côté serveur, et la base interdit elle-même deux réservations qui se chevauchent.

**Tech Stack:** Next.js 16.5 (Server Actions, cacheComponents), `postgres` 3, `zod` 4, `stripe` 23 (adaptateur, testé avec un client simulé), Vitest (unitaires + intégration sur Postgres local), Playwright.

**Spec:** Cahier des charges : démo site de location premium, https://claude.ai/artifact/3ocM1Ake4iWHyHeebSBwZu ; décision utilisateur du 11/12 : « Démo d'abord » (services externes en mode simulé, clés branchées plus tard) ; demandes de la recette indépendante (tarif lié au mode, boucle réservation → planning sur la même base).

## Global Constraints

- Un seul déploiement, une seule base pour client, admin et chauffeur.
- Prix, acompte et caution calculés uniquement côté serveur ; le formulaire n'envoie jamais de montant.
- Acompte : 30 % du total, arrondi à l'euro supérieur. Solde le jour J.
- Caution (sans chauffeur uniquement) : bloquée à la remise des clés, jamais à la réservation ; en lot 2 elle est seulement affichée.
- Tarif lié au mode : avec chauffeur = à l'heure ; sans chauffeur = à la journée ou « Sur demande » (pas de paiement en ligne, la demande part au loueur).
- Mode démo explicite : toute page de paiement simulé affiche « Paiement de démonstration, aucun débit ».
- Données personnelles et documents d'identité : jamais exposés publiquement ; lecture réservée au client (lien privé) et à l'admin.
- Mobile d'abord, textes en français, identité NOCTIS du lot 1.
- Secrets uniquement côté serveur (`DATABASE_URL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `ADMIN_PASSWORD`).

## Review Focus

1. **Deux clients réservent le même véhicule au même moment** : un seul réussit, l'autre voit « Ce créneau vient d'être réservé » et peut choisir une autre date. Test d'intégration en tâche 4 (deux transactions concurrentes).
2. **Montant falsifié dans la requête** : le serveur ignore tout montant reçu et recalcule. Test en tâche 6.
3. **Retour du paiement sans paiement réel** (URL de succès ouverte à la main, webhook rejoué) : la réservation ne passe « confirmée » qu'une fois, et seulement sur événement de paiement valide. Tests en tâche 5.
4. **Dates incohérentes** (fin avant début, passé, durée nulle, plus de 30 jours) : refus avec message clair, côté serveur. Test en tâche 3.
5. **Lien privé de réservation deviné ou modifié** : jeton aléatoire de 32 octets, comparaison à temps constant, 404 sinon. Test en tâche 6.

---

### Task 1: Base Postgres, migrations et identifiants fixes

**Files:**
- Create: `src/lib/db/client.ts`, `scripts/migrate.ts`, `src/lib/db/test-db.ts`, `supabase/migrations/0002_ids_upsert.sql`
- Modify: `src/data/fleet.ts` (UUID fixes), `src/lib/vehicles/seed-sql.ts` (upsert), `src/lib/vehicles/source.ts` (source Postgres), `package.json` (`db:migrate`, `test:db`)
- Test: `src/lib/vehicles/seed-sql.test.ts`, `src/lib/vehicles/postgres-source.test.ts`

**Interfaces:**
- Produces: `getSql(): Sql | null` (null sans `DATABASE_URL`) ; `withTestDb(fn: (sql: Sql) => Promise<void>)` qui crée une base jetable, applique migrations + seed, puis la supprime ; `createPostgresSource(sql: Sql): VehicleSource` ; `getVehicleSource()` choisit Postgres, puis Supabase, puis local.

- [ ] Step 1: Tests qui échouent : le seed contient `on conflict (slug) do update` et plus de `delete from vehicles` ; chaque véhicule de `FLEET` a un `id` UUID v4 fixe et unique ; `createPostgresSource(sql).list()` renvoie 7 véhicules dans l'ordre sur une base de test, `bySlug("xyz")` renvoie null.
- [ ] Step 2: Vérifier l'échec (`npx vitest run src/lib/vehicles`).
- [ ] Step 3: Implémenter : UUID fixes dans `fleet.ts`, insertion de l'`id` dans le seed avec upsert, `scripts/migrate.ts` (applique `supabase/migrations/*.sql` dans l'ordre, une seule fois, table `schema_migrations`, puis `supabase/seed.sql`), `0002` crée l'extension `btree_gist` et la table `schema_migrations` si absente. `0001` : `drop policy if exists` avant `create policy`, et le `grant` aux rôles Supabase seulement s'ils existent (`do $$ … if exists (select from pg_roles where rolname = 'anon') …`).
- [ ] Step 4: Vérifier le succès (`DATABASE_URL=postgres://… npx vitest run`).
- [ ] Step 5: Commit `feat: base Postgres, migrations, identifiants fixes`.

### Task 2: Tarifs liés au mode

**Files:**
- Create: `supabase/migrations/0003_rates.sql`
- Modify: `src/lib/vehicles/types.ts`, `src/data/fleet.ts`, `src/lib/vehicles/format.ts`, `src/lib/vehicles/source.ts`, `src/lib/vehicles/seed-sql.ts`, `src/components/fleet/VehicleCard.tsx`, `src/components/vehicle/BookingBar.tsx`, `src/app/flotte/[slug]/page.tsx`
- Test: `src/lib/vehicles/format.test.ts`, `e2e/product.spec.ts`

**Interfaces:**
- Produces: `type Rate = { mode: "chauffeur"; unit: "heure"; priceEur: number } | { mode: "self"; unit: "jour"; priceEur: number; depositHoldEur: number } | { mode: "self"; unit: "sur_demande" }` ; `Vehicle.rates: Rate[]` (remplace `priceFromEur`, `priceUnit` et `modes`, dérivé : `vehicleModes(v)`) ; `formatRate(r: Rate): string` → « 110 € / heure », « 1 400 € / jour », « Sur demande » ; `formatPriceFrom(v)` → le premier tarif payable en ligne précédé de « À partir de », sinon « Sur demande ».
- Données : Viano 90 €/h ; Classe V 80 €/h ; Maybach 110 €/h avec chauffeur, 1 400 €/jour sans (caution 5 000 €) ; Cullinan 130 €/h avec chauffeur, sans chauffeur Sur demande ; Bentley 1 100 €/jour (caution 5 000 €) ; G 63 900 €/jour (caution 4 000 €) ; Urus 1 000 €/jour (caution 5 000 €).

- [ ] Step 1: Tests qui échouent : `formatRate` pour les trois cas ; `formatPriceFrom` d'un véhicule « Sur demande » seul ; e2e : sur la fiche Maybach, la barre affiche « 110 € / heure » en mode Avec chauffeur et « 1 400 € / jour » après avoir choisi Sans chauffeur ; la fiche Cullinan en Sans chauffeur affiche « Sur demande » et un bouton « Demander un devis ».
- [ ] Step 2: Vérifier l'échec.
- [ ] Step 3: Implémenter : table `vehicle_rates (vehicle_id, mode, unit, price_eur null, deposit_hold_eur null, primary key (vehicle_id, mode))` ; sélecteur de mode sur la fiche (composant client, état dans `?mode=`) qui pilote la barre ; lien de réservation `/reserver?vehicule=<slug>&mode=<mode>`.
- [ ] Step 4: Vérifier le succès (unitaires + `e2e/product.spec.ts` + `e2e/fleet.spec.ts`).
- [ ] Step 5: Commit `feat: tarif lié au mode (heure, jour, sur demande)`.

### Task 3: Moteur de devis

**Files:**
- Create: `src/lib/booking/catalog.ts` (prestations et options), `src/lib/booking/quote.ts`, `src/lib/booking/schema.ts`
- Test: `src/lib/booking/quote.test.ts`, `src/lib/booking/schema.test.ts`

**Interfaces:**
- Produces:
  - `SERVICES` : `transfert-aeroport` (forfait 2 h minimum), `soiree`, `clip`, `tournee`, `mise-a-disposition` (toutes à l'heure, 3 h minimum sauf transfert) ; `EXTRAS` : champagne 120 €, eclairage-ambiance 60 €, photographe 250 €, deco-anniversaire 90 €, accueil-pancarte 30 €, siege-enfant 0 €.
  - `bookingInputSchema` (zod, union discriminée sur `mode`) : chauffeur `{ vehicleSlug, mode, serviceId, start (ISO), hours (entier ≥ minimum), pickup, dropoff, passengers (1 à places), extras: {id, qty}[] }` ; self `{ vehicleSlug, mode, startDate, endDate }` ; plus `customer { firstName, lastName, email, phone }`.
  - `quoteBooking(input: BookingInput, vehicle: Vehicle, now: Date): Quote | QuoteRefusal` avec `Quote = { lines: {label, amountEur}[]; totalEur; depositEur; depositHoldEur: number | null; payableOnline: boolean; start: Date; end: Date }`.

- [ ] Step 1: Tests qui échouent : Viano soirée 4 h + champagne = 4 × 90 + 120 = 480 €, acompte 144 € ; Maybach sans chauffeur 3 jours = 4 200 €, acompte 1 260 €, caution affichée 5 000 € ; Cullinan sans chauffeur → `payableOnline: false`, total null ; transfert aéroport 1 h demandée → refus « 2 h minimum » ; fin avant début, date passée, plus de 30 jours, passagers au-delà des places → refus avec message ; un mode non proposé par le véhicule → refus ; acompte arrondi à l'euro supérieur (total 95 € → 29 €).
- [ ] Step 2: Vérifier l'échec. Step 3: Implémenter. Step 4: Vérifier le succès.
- [ ] Step 5: Commit `feat: moteur de devis côté serveur`.

### Task 4: Réservations, disponibilités et anti-chevauchement

**Files:**
- Create: `supabase/migrations/0004_bookings.sql`, `src/lib/booking/repository.ts`
- Test: `src/lib/booking/repository.test.ts` (intégration Postgres)

**Interfaces:**
- Produces:
  - Tables : `customers`, `bookings (id uuid, reference text unique ex. NX-7K3F9Q, access_token_hash, vehicle_id, mode, service_id, period tstzrange, status, pickup, dropoff, passengers, total_eur, deposit_eur, deposit_hold_eur, source text default 'site', created_at)`, `booking_extras`, `payments`. Statuts : `demande` (sur demande), `attente_paiement`, `confirmee`, `annulee`, `expiree`. Contrainte : `exclude using gist (vehicle_id with =, period with &&) where (status in ('attente_paiement','confirmee'))`.
  - `createBooking(sql, input, quote): Promise<{ booking: BookingRecord; accessToken: string } | { error: "creneau_pris" }>` (transaction ; erreur Postgres 23P01 traduite en `creneau_pris`).
  - `isAvailable(sql, vehicleId, start, end): Promise<boolean>`.
  - `expireStaleBookings(sql, now)` : `attente_paiement` de plus de 30 minutes → `expiree` (libère le créneau).
  - `listBookingsBetween(sql, from, to): Promise<PlanningRow[]>`.

- [ ] Step 1: Tests qui échouent : création puis relecture ; deux réservations qui se chevauchent sur le même véhicule → la seconde renvoie `creneau_pris` ; même créneau sur deux véhicules différents → OK ; une réservation `expiree` ne bloque plus ; deux `createBooking` lancées en parallèle (Promise.all, deux connexions) → exactement une réussite ; `listBookingsBetween` renvoie la réservation avec véhicule et client.
- [ ] Step 2 à 5: échec, implémentation, succès, commit `feat: réservations et anti-chevauchement en base`.

### Task 5: Paiement (démo et Stripe) et confirmation

**Files:**
- Create: `src/lib/payments/types.ts`, `src/lib/payments/demo.ts`, `src/lib/payments/stripe.ts`, `src/lib/payments/index.ts`, `src/app/paiement-demo/[reference]/page.tsx`, `src/app/api/stripe/webhook/route.ts`
- Test: `src/lib/payments/demo.test.ts`, `src/lib/payments/stripe.test.ts`

**Interfaces:**
- Produces:
  - `type PaymentProvider = { name: "demo" | "stripe"; startDeposit(b: BookingRecord, returnUrl: string): Promise<{ redirectUrl: string }> }` ; `getPaymentProvider()` : Stripe si `STRIPE_SECRET_KEY`, sinon démo.
  - `markDepositPaid(sql, bookingId, providerRef): Promise<"confirmee" | "deja_confirmee" | "introuvable">` (idempotent, ligne dans `payments`).
  - Stripe : Checkout Session `mode: payment`, montant = `deposit_eur × 100`, `metadata.booking_id` ; webhook vérifie la signature (`STRIPE_WEBHOOK_SECRET`) et appelle `markDepositPaid` sur `checkout.session.completed`.
  - Démo : page `/paiement-demo/[reference]?t=<jeton>` qui affiche le récapitulatif, la mention de démonstration et un bouton « Payer l'acompte (démo) » (Server Action qui vérifie le jeton puis appelle `markDepositPaid`).

- [ ] Step 1: Tests qui échouent : `markDepositPaid` deux fois → `confirmee` puis `deja_confirmee`, une seule ligne `payments` ; webhook avec signature invalide → 400 et aucun changement ; webhook valide (client Stripe simulé : `constructEvent` stub) → confirmée ; `startDeposit` Stripe envoie le bon montant en centimes et l'URL de retour (client simulé) ; action démo avec mauvais jeton → refus.
- [ ] Step 2 à 5: échec, implémentation, succès, commit `feat: paiement de l'acompte (démo et Stripe test)`.

### Task 6: Parcours de réservation et page de suivi

**Files:**
- Create: `src/app/reserver/page.tsx` (remplace la page d'attente), `src/components/booking/BookingForm.tsx` (client, étapes), `src/app/reserver/actions.ts`, `src/app/reservation/[reference]/page.tsx`, `src/lib/booking/token.ts`
- Test: `src/lib/booking/token.test.ts`, `e2e/booking.spec.ts`

**Interfaces:**
- Consumes: tâches 2 à 5.
- Produces: `createBookingAction(formData)` : valide avec `bookingInputSchema` (les champs de montant éventuels sont ignorés), recalcule avec `quoteBooking`, crée la réservation, puis redirige vers le paiement (payable) ou vers la page de suivi (sur demande) ; `previewQuoteAction(input)` pour l'affichage du prix en direct ; `verifyAccessToken(token, hash): boolean` à temps constant.
- Étapes du formulaire : 1. Mode (si le véhicule en propose deux) ; 2. Détails (avec chauffeur : prestation, date, heure, durée, départ, arrivée, passagers ; sans chauffeur : dates de début et de fin) ; 3. Composer sa soirée (avec chauffeur uniquement) ; 4. Coordonnées et récapitulatif avec prix, acompte, caution. Barre d'action fixe en bas, accessible au pouce.
- Page de suivi `/reservation/[reference]?t=<jeton>` : statut, récapitulatif, montants, bouton WhatsApp avec la référence.

- [ ] Step 1: Tests qui échouent : jeton correct/incorrect/longueur différente ; e2e mobile : Viano, soirée 4 h, champagne → récapitulatif 480 €, acompte 144 € → paiement démo → page de suivi « Confirmée » ; e2e : Cullinan sans chauffeur → « Demande envoyée », aucun paiement ; e2e : formulaire soumis avec un champ `totalEur=1` ajouté → montant serveur inchangé ; e2e : lien de suivi avec jeton modifié → 404 ; e2e : créneau déjà pris → message « Ce créneau vient d'être réservé ».
- [ ] Step 2 à 5: échec, implémentation, succès, commit `feat: parcours de réservation et suivi`.

### Task 7: Documents du conducteur (sans chauffeur)

**Files:**
- Create: `supabase/migrations/0005_documents.sql`, `src/lib/documents/store.ts`, `src/components/booking/DocumentUpload.tsx`
- Modify: `src/components/booking/BookingForm.tsx`, `src/app/reserver/actions.ts`
- Test: `src/lib/documents/store.test.ts`, `e2e/booking.spec.ts`

**Interfaces:**
- Produces: table `documents (id, booking_id, kind 'permis'|'identite', mime, bytes bytea, size, created_at)` ; `saveDocument(sql, bookingId, kind, file: { type: string; bytes: Uint8Array })` refuse hors JPEG/PNG/PDF et au-delà de 5 Mo ; adaptateur remplaçable par Supabase Storage plus tard (`DocumentStore`).

- [ ] Step 1: Tests qui échouent : type refusé, taille refusée, sauvegarde OK ; e2e : réservation G 63 sans chauffeur avec permis et pièce d'identité factices → confirmée après paiement démo ; sans documents → étape bloquée avec message.
- [ ] Step 2 à 5: échec, implémentation, succès, commit `feat: envoi du permis et de la pièce d'identité`.

### Task 8: Planning minimal et boucle complète

**Files:**
- Create: `src/app/admin/planning/page.tsx`, `src/app/admin/login/page.tsx`, `src/lib/admin/session.ts`, `e2e/loop.spec.ts`
- Modify: `README.md`, `.env.example`

**Interfaces:**
- Produces: accès admin par mot de passe `ADMIN_PASSWORD` (cookie signé HMAC, httpOnly, 12 h) ; `/admin/planning` : réservations des 14 prochains jours groupées par véhicule (référence, client, créneau, mode, statut, montant), lues avec `listBookingsBetween`, sans cache ; non connecté → redirection vers `/admin/login`.

- [ ] Step 1: Tests qui échouent : e2e boucle complète : réserver la Viano côté client (mobile) → payer en démo → se connecter à l'admin (desktop) → la réservation apparaît dans le planning avec le statut « Confirmée » et le bon montant ; `/admin/planning` sans session → redirection ; mauvais mot de passe → refus.
- [ ] Step 2 à 4: échec, implémentation, succès.
- [ ] Step 5: README (variables, `npm run db:migrate`, passage de la démo à Stripe test et à la base Supabase), commit `feat: planning minimal et boucle réservation complète`.
