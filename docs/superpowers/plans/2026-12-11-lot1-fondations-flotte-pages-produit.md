# Lot 1 : fondations, flotte et pages produit immersives (plan d'implémentation)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mettre en ligne un site vitrine de luxe navigable : accueil immersif, catalogue de 7 véhicules et une page produit 3D par véhicule, sur la même base que les lots suivants.

**Architecture:** Une seule application Next.js (App Router, TypeScript) déployée sur Vercel, lisant une base Supabase. Les pages publiques sont rendues côté serveur ; le visualiseur 3D est un composant client chargé à la demande, avec un repli image quand l'appareil ne suit pas.

**Tech Stack:** Next.js 15, React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Supabase (Postgres, supabase-js, CLI locale), React Three Fiber + drei (Three.js), GSAP + ScrollTrigger, Lenis, Framer Motion, Vitest, Playwright.

**Spec:** Cahier des charges : démo site de location premium, https://claude.ai/artifact/3ocM1Ake4iWHyHeebSBwZu

### Découpage global en lots (un plan par lot, rédigé au moment de le lancer)

| Lot | Contenu | Montrable seul |
| --- | --- | --- |
| **1 (ce plan)** | Fondations, design system, flotte, pages produit 3D, déploiement | Oui : vitrine de luxe |
| 2 | Comptes, réservation (2 parcours), composer sa soirée, calcul de prix, anti-chevauchement, Stripe test | Oui : on réserve et on paie |
| 3 | Admin : tableau de bord, planning, demandes, documents, flotte, tarifs, mode démo | Oui : le loueur pilote |
| 4 | Assistant de réservation IA | Oui |
| 5 | Page chauffeur et suivi en direct (réel et simulé) | Oui |
| 6 | État des lieux et contrat, kit réseaux sociaux, emails, version anglaise | Oui |

## Global Constraints

- Une seule application, un seul déploiement Vercel, une seule base Supabase pour client, admin et chauffeur.
- Mobile d'abord : chaque écran est validé à 390 px de large avant l'ordinateur.
- Ambiance : fonds noirs et anthracite, une seule couleur d'accent (champagne ou or mat).
- Respect de `prefers-reduced-motion` : aucune animation de défilement ni rotation 3D automatique quand il est actif.
- Nom et logo de marque fictifs, centralisés dans `src/lib/brand.ts` (`BRAND_NAME = "NOCTIS"`), remplaçables en un seul endroit.
- Aucun logo de constructeur utilisé comme décor ou identité ; les noms de modèles apparaissent seulement comme désignation du véhicule loué.
- Modèles 3D au format GLB compressé Draco, licence consignée dans `public/models/LICENSES.md` ; un véhicule sans modèle reste parfaitement présentable.
- Textes du site en français ; prix de démo fictifs.
- Bouton WhatsApp toujours visible, numéro lu dans `NEXT_PUBLIC_WHATSAPP_NUMBER`.
- Clés secrètes uniquement côté serveur.

## Review Focus

1. **Slug inconnu** (`/flotte/xyz`) : page 404 soignée dans l'identité du site, jamais une erreur. Test dans la tâche 6.
2. **Véhicule sans modèle 3D** (`model_url` nul) : la page produit affiche le repli image, sans zone vide ni erreur console. Test dans la tâche 5.
3. **Téléphone peu puissant, sans WebGL ou avec réduction des animations** : repli image, page fluide. Test dans les tâches 4 et 5.
4. **Modèle 3D lourd sur réseau mobile** : rien n'est téléchargé sur l'accueil ; sur la page produit, une affiche s'affiche pendant le chargement. Test dans la tâche 6.
5. **Message WhatsApp avec accents et caractères spéciaux** (« Mercedes-Maybach Classe S, samedi 20h & retour ») : correctement encodé dans le lien. Test dans la tâche 1.

---

### Task 1: Socle de l'application, identité et bouton WhatsApp

**Files:**
- Create: projet Next.js à la racine (`create-next-app` avec TypeScript, Tailwind, App Router, dossier `src/`)
- Create: `src/lib/brand.ts`, `src/lib/whatsapp.ts`, `src/app/layout.tsx`, `src/app/globals.css`, `src/components/site/Header.tsx`, `src/components/site/WhatsAppButton.tsx`, `src/components/site/SmoothScroll.tsx`
- Create: `vitest.config.ts`, `playwright.config.ts`, `.env.example`
- Test: `src/lib/whatsapp.test.ts`, `e2e/shell.spec.ts`

**Interfaces:**
- Produces: `BRAND_NAME: string`, `BRAND_TAGLINE: string` ; `buildWhatsAppUrl(number: string, text: string): string` ; jetons de couleur Tailwind `bg-ink` (#0A0A0B), `bg-graphite` (#151517), `text-champagne` / `border-champagne` (#C9A96E), `text-mist` (#A1A1AA) ; composant `<WhatsAppButton text?: string />`.

- [ ] **Step 1: Créer le projet et installer les outils**

Run: `npx create-next-app@latest . --ts --tailwind --app --src-dir --eslint --import-alias "@/*"` puis `npx shadcn@latest init`, puis `npm i lenis framer-motion` et `npm i -D vitest @vitejs/plugin-react jsdom @testing-library/react @playwright/test`.
Expected: `npm run dev` affiche la page par défaut sur http://localhost:3000.

- [ ] **Step 2: Écrire le test qui échoue pour le lien WhatsApp**

```ts
import { buildWhatsAppUrl } from "./whatsapp";

test("garde uniquement les chiffres du numéro", () => {
  expect(buildWhatsAppUrl("+33 6 12-34-56-78", "Bonjour")).toBe("https://wa.me/33612345678?text=Bonjour");
});

test("encode accents et caractères spéciaux", () => {
  const url = buildWhatsAppUrl("33612345678", "Mercedes-Maybach Classe S, samedi 20h & retour");
  expect(url).toBe("https://wa.me/33612345678?text=Mercedes-Maybach%20Classe%20S%2C%20samedi%2020h%20%26%20retour");
});
```

- [ ] **Step 3: Lancer le test pour vérifier qu'il échoue**

Run: `npx vitest run src/lib/whatsapp.test.ts`
Expected: FAIL, module `./whatsapp` introuvable.

- [ ] **Step 4: Implémenter `buildWhatsAppUrl(number: string, text: string): string` dans `src/lib/whatsapp.ts`**

Chiffres seuls via `replace(/\D/g, "")`, texte via `encodeURIComponent`.

- [ ] **Step 5: Lancer le test pour vérifier qu'il passe**

Run: `npx vitest run src/lib/whatsapp.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 6: Poser l'identité et la coquille**

`brand.ts` : `BRAND_NAME = "NOCTIS"`, `BRAND_TAGLINE = "Location de prestige, avec ou sans chauffeur"`. `globals.css` : jetons de couleur ci-dessus, fond `ink` par défaut. Polices via `next/font/google` : titres `Cormorant Garamond` (600), texte `Inter`. `layout.tsx` : `lang="fr"`, `Header` (nom de marque, liens Flotte et Contact), `WhatsAppButton` fixe en bas à droite (au-dessus de la barre de réservation mobile, `bottom-24` sur mobile), `SmoothScroll` qui démarre Lenis sauf si `prefers-reduced-motion`.

- [ ] **Step 7: Écrire le test de bout en bout de la coquille**

```ts
import { test, expect } from "@playwright/test";

test("la coquille affiche la marque et le bouton WhatsApp", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("banner")).toContainText("NOCTIS");
  const wa = page.getByRole("link", { name: /whatsapp/i });
  await expect(wa).toHaveAttribute("href", /^https:\/\/wa\.me\/\d+\?text=/);
});
```

`playwright.config.ts` : projets `mobile` (iPhone 14) et `desktop` (Chrome 1440×900), `webServer` sur `npm run dev`.

- [ ] **Step 8: Lancer les tests de bout en bout**

Run: `npx playwright test e2e/shell.spec.ts`
Expected: PASS sur mobile et desktop.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: socle Next.js, identité NOCTIS, bouton WhatsApp"
```

---

### Task 2: Base Supabase, flotte de démo et lecture des véhicules

**Files:**
- Create: `supabase/migrations/0001_vehicles.sql`, `supabase/seed.sql`
- Create: `src/lib/supabase/server.ts`, `src/lib/vehicles/types.ts`, `src/lib/vehicles/queries.ts`, `src/lib/vehicles/format.ts`
- Test: `src/lib/vehicles/queries.test.ts`, `src/lib/vehicles/format.test.ts`

**Interfaces:**
- Consumes: rien.
- Produces:
  - `type VehicleMode = "chauffeur" | "self"`
  - `type Hotspot = { id: string; label: string; description: string; position: [number, number, number] }`
  - `type Vehicle = { id: string; slug: string; name: string; brand: string; category: "van" | "berline" | "suv" | "coupe"; modes: VehicleMode[]; seats: number; priceFromEur: number; priceUnit: "heure" | "jour"; tagline: string; specs: { label: string; value: string }[]; photos: string[]; modelUrl: string | null; sequenceFrames: number | null; hotspots: Hotspot[] }`
  - `createServerClient(): SupabaseClient` (clé anonyme, lecture publique)
  - `getVehicles(client: SupabaseClient): Promise<Vehicle[]>` triés par `sort_order`
  - `getVehicleBySlug(client: SupabaseClient, slug: string): Promise<Vehicle | null>`
  - `formatPriceFrom(v: Pick<Vehicle, "priceFromEur" | "priceUnit">): string`
  - `modeLabels(modes: VehicleMode[]): string[]`
  - `filterVehiclesByMode(vehicles: Vehicle[], mode: VehicleMode | "all"): Vehicle[]`

- [ ] **Step 1: Démarrer Supabase en local**

Run: `npx supabase init && npx supabase start` (Docker requis).
Expected: URL API et clé anonyme affichées ; les copier dans `.env.local` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`).

- [ ] **Step 2: Écrire la migration `0001_vehicles.sql`**

Table `vehicles` : `id uuid pk default gen_random_uuid()`, `slug text unique not null`, `name text not null`, `brand text not null`, `category text not null check (category in ('van','berline','suv','coupe'))`, `modes text[] not null check (cardinality(modes) > 0 and modes <@ array['chauffeur','self'])`, `seats int not null`, `price_from_eur int not null`, `price_unit text not null check (price_unit in ('heure','jour'))`, `tagline text not null`, `specs jsonb not null default '[]'`, `photos text[] not null default '{}'`, `model_url text`, `sequence_frames int`, `hotspots jsonb not null default '[]'`, `status text not null default 'active'`, `sort_order int not null`. RLS activée, politique `select` publique sur `status = 'active'`.

- [ ] **Step 3: Écrire `seed.sql` avec les 7 véhicules (prix fictifs)**

| sort_order | slug | name | brand | category | modes | seats | prix | unité |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | viano-vip-lounge | Viano VIP Lounge | Mercedes-Benz | van | chauffeur | 7 | 90 | heure |
| 2 | maybach-classe-s | Classe S | Mercedes-Maybach | berline | chauffeur, self | 4 | 110 | heure |
| 3 | rolls-royce-cullinan | Cullinan | Rolls-Royce | suv | chauffeur, self | 5 | 130 | heure |
| 4 | classe-v-exclusive | Classe V Exclusive | Mercedes-Benz | van | chauffeur | 7 | 80 | heure |
| 5 | bentley-continental-gt | Continental GT | Bentley | coupe | self | 4 | 1100 | jour |
| 6 | amg-g63 | G 63 | Mercedes-AMG | suv | self | 5 | 900 | jour |
| 7 | lamborghini-urus | Urus | Lamborghini | suv | self | 5 | 1000 | jour |

Chaque ligne : une `tagline` d'une phrase, 4 `specs` (par exemple Puissance, 0 à 100 km/h, Places, Atout), 4 photos sous `/vehicles/<slug>/1.webp` à `4.webp`, `model_url` = `/models/<slug>.glb` uniquement pour les véhicules dont le GLB est présent (au moins Viano VIP Lounge et Classe G), sinon `null` ; 2 à 4 `hotspots` pour ceux qui ont un modèle. `amg-g63` garde `model_url` nul dans la base de test pour exercer le repli (voir Review Focus 2) : la tâche 5 le teste.

Run: `npx supabase db reset`
Expected: migration et seed appliqués sans erreur.

- [ ] **Step 4: Écrire les tests qui échouent**

`queries.test.ts` (contre la base locale) :

```ts
test("renvoie les 7 véhicules dans l'ordre", async () => {
  const vs = await getVehicles(createServerClient());
  expect(vs).toHaveLength(7);
  expect(vs[0].slug).toBe("viano-vip-lounge");
  expect(vs[1].modes).toEqual(["chauffeur", "self"]);
});

test("slug inconnu renvoie null", async () => {
  expect(await getVehicleBySlug(createServerClient(), "xyz")).toBeNull();
});

test("convertit snake_case en camelCase", async () => {
  const v = await getVehicleBySlug(createServerClient(), "bentley-continental-gt");
  expect(v?.priceFromEur).toBe(1100);
  expect(v?.priceUnit).toBe("jour");
});
```

`format.test.ts` :

```ts
test("prix à l'heure", () => {
  expect(formatPriceFrom({ priceFromEur: 90, priceUnit: "heure" })).toBe("À partir de 90 € / heure");
});
test("séparateur de milliers français", () => {
  expect(formatPriceFrom({ priceFromEur: 1100, priceUnit: "jour" })).toBe("À partir de 1 100 € / jour");
});
test("libellés de modes", () => {
  expect(modeLabels(["chauffeur", "self"])).toEqual(["Avec chauffeur", "Sans chauffeur"]);
});
test("un véhicule aux deux modes apparaît dans les deux filtres", () => {
  const both = { modes: ["chauffeur", "self"] } as Vehicle;
  const self = { modes: ["self"] } as Vehicle;
  expect(filterVehiclesByMode([both, self], "chauffeur")).toEqual([both]);
  expect(filterVehiclesByMode([both, self], "self")).toEqual([both, self]);
  expect(filterVehiclesByMode([both, self], "all")).toEqual([both, self]);
});
```

- [ ] **Step 5: Lancer les tests pour vérifier qu'ils échouent**

Run: `npx vitest run src/lib/vehicles`
Expected: FAIL, modules introuvables.

- [ ] **Step 6: Implémenter `server.ts`, `types.ts`, `queries.ts`, `format.ts` avec les signatures ci-dessus**

Milliers via `toLocaleString("fr-FR")` (qui produit U+202F).

- [ ] **Step 7: Lancer les tests pour vérifier qu'ils passent**

Run: `npx vitest run src/lib/vehicles`
Expected: PASS (7 tests).

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: table vehicles, flotte de démo, lecture et formatage"
```

---

### Task 3: Accueil immersif et catalogue filtrable

**Files:**
- Create: `src/app/page.tsx`, `src/app/flotte/page.tsx`, `src/components/fleet/VehicleCard.tsx`, `src/components/fleet/FleetFilter.tsx`, `src/components/home/Hero.tsx`
- Create: `public/hero/hero.mp4`, `public/hero/poster.webp` (vidéo de nuit libre de droits, moins de 6 Mo, sans son)
- Test: `e2e/home.spec.ts`, `e2e/fleet.spec.ts`

**Interfaces:**
- Consumes: `getVehicles`, `formatPriceFrom`, `modeLabels`, `filterVehiclesByMode` (tâche 2).
- Produces: `<VehicleCard vehicle: Vehicle />` qui pointe vers `/flotte/<slug>` ; filtre piloté par le paramètre d'URL `?mode=chauffeur|self`.

- [ ] **Step 1: Écrire les tests qui échouent**

```ts
test("l'accueil présente la flotte et mène à une fiche", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const cards = page.getByTestId("vehicle-card");
  await expect(cards).toHaveCount(7);
  await cards.first().click();
  await expect(page).toHaveURL(/\/flotte\/viano-vip-lounge$/);
});

test("l'accueil ne télécharge aucun modèle 3D", async ({ page }) => {
  const glb: string[] = [];
  page.on("request", (r) => { if (r.url().endsWith(".glb")) glb.push(r.url()); });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(glb).toEqual([]);
});

test("le filtre avec chauffeur garde 4 véhicules", async ({ page }) => {
  await page.goto("/flotte?mode=chauffeur");
  await expect(page.getByTestId("vehicle-card")).toHaveCount(4);
});

test("le filtre sans chauffeur garde 5 véhicules", async ({ page }) => {
  await page.goto("/flotte?mode=self");
  await expect(page.getByTestId("vehicle-card")).toHaveCount(5);
});
```

- [ ] **Step 2: Lancer les tests pour vérifier qu'ils échouent**

Run: `npx playwright test e2e/home.spec.ts e2e/fleet.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Construire l'accueil et le catalogue**

Hero plein écran : vidéo en boucle (`muted playsInline autoPlay`, affiche à la place si `prefers-reduced-motion`), titre en Cormorant, accroche, bouton « Découvrir la flotte ». Puis grille de `VehicleCard` (photo 1, marque en petit, nom en grand, `formatPriceFrom`, badges de modes), apparition au défilement avec Framer Motion. Catalogue : même grille + `FleetFilter` (Tous, Avec chauffeur, Sans chauffeur) qui met à jour `?mode=`.

- [ ] **Step 4: Lancer les tests pour vérifier qu'ils passent**

Run: `npx playwright test e2e/home.spec.ts e2e/fleet.spec.ts`
Expected: PASS sur mobile et desktop.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: accueil immersif et catalogue filtrable"
```

---

### Task 4: Choix 3D ou repli selon l'appareil

**Files:**
- Create: `src/lib/device/should-use-3d.ts`, `src/lib/device/use-device-capabilities.ts`
- Test: `src/lib/device/should-use-3d.test.ts`

**Interfaces:**
- Produces:
  - `type DeviceCapabilities = { webgl: boolean; reducedMotion: boolean; deviceMemory?: number; saveData?: boolean }`
  - `shouldUse3D(c: DeviceCapabilities): boolean`
  - `useDeviceCapabilities(): DeviceCapabilities | null` (`null` tant que le navigateur n'a pas été interrogé)

- [ ] **Step 1: Écrire les tests qui échouent**

```ts
const ok = { webgl: true, reducedMotion: false, deviceMemory: 8, saveData: false };
test("appareil capable", () => expect(shouldUse3D(ok)).toBe(true));
test("sans WebGL", () => expect(shouldUse3D({ ...ok, webgl: false })).toBe(false));
test("réduction des animations", () => expect(shouldUse3D({ ...ok, reducedMotion: true })).toBe(false));
test("moins de 4 Go de mémoire", () => expect(shouldUse3D({ ...ok, deviceMemory: 2 })).toBe(false));
test("mode économie de données", () => expect(shouldUse3D({ ...ok, saveData: true })).toBe(false));
test("mémoire inconnue (Safari) reste en 3D", () => expect(shouldUse3D({ ...ok, deviceMemory: undefined })).toBe(true));
```

- [ ] **Step 2: Lancer les tests pour vérifier qu'ils échouent**

Run: `npx vitest run src/lib/device`
Expected: FAIL.

- [ ] **Step 3: Implémenter `shouldUse3D` et `useDeviceCapabilities`**

Le hook lit `canvas.getContext("webgl2")`, `matchMedia("(prefers-reduced-motion: reduce)")`, `navigator.deviceMemory`, `navigator.connection?.saveData`.

- [ ] **Step 4: Lancer les tests pour vérifier qu'ils passent**

Run: `npx vitest run src/lib/device`
Expected: PASS (6 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: détection des capacités pour la 3D"
```

---

### Task 5: Visualiseur 3D avec points d'intérêt et repli image

**Files:**
- Create: `src/components/vehicle/VehicleViewer.tsx` (aiguillage), `src/components/vehicle/VehicleCanvas.tsx` (client, R3F), `src/components/vehicle/HotspotMarker.tsx`, `src/components/vehicle/ImageFallback.tsx`
- Create: `public/models/<slug>.glb` pour les véhicules retenus, `public/models/LICENSES.md`
- Test: `e2e/viewer.spec.ts`

**Interfaces:**
- Consumes: `Vehicle`, `Hotspot` (tâche 2) ; `useDeviceCapabilities`, `shouldUse3D` (tâche 4).
- Produces: `<VehicleViewer vehicle: Vehicle />` qui rend `data-testid="viewer-3d"` (canvas) ou `data-testid="viewer-fallback"` (image) ; l'affiche de chargement porte `data-testid="viewer-poster"`, chaque point d'intérêt `data-testid="hotspot"`, son détail ouvert `data-testid="hotspot-detail"`.

- [ ] **Step 1: Installer la 3D et préparer les modèles**

Run: `npm i three @react-three/fiber @react-three/drei` puis, pour chaque GLB source, `npx gltf-transform optimize in.glb public/models/<slug>.glb --compress draco --texture-compress webp`.
Expected: chaque fichier sous 8 Mo ; source, auteur et licence de chacun notés dans `LICENSES.md`.

- [ ] **Step 2: Écrire les tests qui échouent**

```ts
test("desktop capable : canvas 3D sur la Viano", async ({ page }) => {
  await page.goto("/flotte/viano-vip-lounge");
  await expect(page.getByTestId("viewer-3d")).toBeVisible();
});

test("réduction des animations : repli image", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/flotte/viano-vip-lounge");
  await expect(page.getByTestId("viewer-fallback")).toBeVisible();
  await expect(page.getByTestId("viewer-3d")).toHaveCount(0);
});

test("véhicule sans modèle : repli image sans erreur console", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto("/flotte/amg-g63");
  await expect(page.getByTestId("viewer-fallback")).toBeVisible();
  expect(errors).toEqual([]);
});

test("un point d'intérêt ouvre son détail", async ({ page }) => {
  await page.goto("/flotte/viano-vip-lounge");
  await page.getByTestId("hotspot").first().click();
  await expect(page.getByTestId("hotspot-detail")).toBeVisible();
});
```

- [ ] **Step 3: Lancer les tests pour vérifier qu'ils échouent**

Run: `npx playwright test e2e/viewer.spec.ts --project=desktop`
Expected: FAIL.

- [ ] **Step 4: Implémenter le visualiseur**

`VehicleViewer` : tant que `useDeviceCapabilities()` vaut `null`, affiche l'image 1 en affiche ; puis `VehicleCanvas` via `next/dynamic` (`ssr: false`) si `modelUrl` non nul et `shouldUse3D` vrai, sinon `ImageFallback`. `VehicleCanvas` : `useGLTF` avec décodeur Draco, `Environment` de studio sombre, `ContactShadows`, `OrbitControls` (pas de déplacement latéral, zoom borné, rotation automatique lente stoppée au premier toucher), 4 angles prédéfinis (Face, Profil, Trois-quarts, Intérieur) animés en douceur, `<Html>` de drei pour chaque `HotspotMarker` dont le clic ouvre le détail (libellé et description). Pendant le chargement, l'affiche reste visible avec une fine barre de progression champagne (`useProgress`). `ImageFallback` : séquence d'images au glisser si `sequenceFrames` est renseigné, sinon carrousel des photos.

- [ ] **Step 5: Lancer les tests pour vérifier qu'ils passent**

Run: `npx playwright test e2e/viewer.spec.ts --project=desktop`
Expected: PASS (4 tests).

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: visualiseur 3D, points d'intérêt et repli image"
```

---

### Task 6: Page produit véhicule

**Files:**
- Create: `src/app/flotte/[slug]/page.tsx`, `src/app/flotte/[slug]/not-found.tsx`, `src/components/vehicle/ScrollStory.tsx`, `src/components/vehicle/InteriorGallery.tsx`, `src/components/vehicle/KeySpecs.tsx`, `src/components/vehicle/BookingBar.tsx`, `src/app/reserver/page.tsx` (page d'attente jusqu'au lot 2)
- Test: `e2e/product.spec.ts`

**Interfaces:**
- Consumes: `getVehicleBySlug`, `formatPriceFrom`, `modeLabels` (tâche 2) ; `<VehicleViewer />` (tâche 5) ; `buildWhatsAppUrl` (tâche 1).
- Produces: route `/flotte/[slug]` ; `BookingBar` qui pointe vers `/reserver?vehicule=<slug>` (le lot 2 remplace la page d'attente par le vrai parcours).

- [ ] **Step 1: Écrire les tests qui échouent**

```ts
test("la page produit raconte le véhicule", async ({ page }) => {
  await page.goto("/flotte/maybach-classe-s");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Classe S/);
  await expect(page.getByText("Avec chauffeur")).toBeVisible();
  await expect(page.getByText("Sans chauffeur")).toBeVisible();
  await expect(page.getByTestId("key-specs")).toBeVisible();
});

test("la barre de réservation reste visible et mène au parcours", async ({ page }) => {
  await page.goto("/flotte/maybach-classe-s");
  await page.mouse.wheel(0, 3000);
  const bar = page.getByTestId("booking-bar");
  await expect(bar).toBeVisible();
  await expect(bar).toContainText("À partir de 110 € / heure");
  await bar.getByRole("link", { name: /réserver/i }).click();
  await expect(page).toHaveURL(/\/reserver\?vehicule=maybach-classe-s$/);
});

test("le bouton WhatsApp mentionne le véhicule consulté", async ({ page }) => {
  await page.goto("/flotte/maybach-classe-s");
  const href = await page.getByRole("link", { name: /whatsapp/i }).getAttribute("href");
  expect(decodeURIComponent(href!)).toContain("Mercedes-Maybach Classe S");
});

test("slug inconnu : 404 dans l'identité du site", async ({ page }) => {
  const res = await page.goto("/flotte/xyz");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("link", { name: /voir la flotte/i })).toBeVisible();
});

test("affiche visible pendant le chargement du modèle", async ({ page }) => {
  await page.route("**/*.glb", async (r) => { await new Promise((ok) => setTimeout(ok, 3000)); await r.continue(); });
  await page.goto("/flotte/viano-vip-lounge");
  await expect(page.getByTestId("viewer-poster")).toBeVisible();
});
```

- [ ] **Step 2: Lancer les tests pour vérifier qu'ils échouent**

Run: `npx playwright test e2e/product.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Construire la page**

Ordre des sections, conformément au cahier des charges : ouverture (visualiseur, marque, nom en très grand, tagline), récit au défilement (`ScrollStory` avec GSAP ScrollTrigger : la caméra du canvas pivote pendant que 3 arguments tirés des `specs` apparaissent ; version statique si la réduction des animations est active), intérieur (`InteriorGallery` plein écran), chiffres clés (`KeySpecs`), `BookingBar` fixe en bas (prix `formatPriceFrom` + bouton Réserver). `WhatsAppButton` reçoit `text = "Bonjour, je suis intéressé par le/la <brand> <name>."`. `notFound()` si `getVehicleBySlug` renvoie `null`. Métadonnées : titre `<brand> <name> | NOCTIS`. Page `/reserver` : message « Réservation en ligne bientôt disponible » et bouton WhatsApp.

- [ ] **Step 4: Lancer les tests pour vérifier qu'ils passent**

Run: `npx playwright test e2e/product.spec.ts`
Expected: PASS sur mobile et desktop.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: page produit véhicule immersive"
```

---

### Task 7: Déploiement de test

**Files:**
- Create: `README.md` (installation, variables, commandes, déploiement)
- Modify: `.env.example`

**Interfaces:**
- Produces: une adresse Vercel de test publique, base Supabase hébergée remplie avec la flotte de démo.

- [ ] **Step 1: Créer le projet Supabase hébergé et y pousser le schéma**

Run: `npx supabase link --project-ref <ref>` puis `npx supabase db push` puis exécuter `supabase/seed.sql` sur la base distante.
Expected: 7 lignes dans `vehicles` côté tableau de bord Supabase.

- [ ] **Step 2: Déployer sur Vercel**

Run: `npx vercel link` puis renseigner `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_WHATSAPP_NUMBER`, puis `npx vercel --prod`.
Expected: l'adresse renvoyée affiche l'accueil avec les 7 véhicules.

- [ ] **Step 3: Lancer toute la suite contre l'adresse déployée**

Run: `PLAYWRIGHT_BASE_URL=<adresse> npx playwright test`
Expected: PASS sur mobile et desktop.

- [ ] **Step 4: Vérification à l'œil sur un vrai téléphone**

Ouvrir l'adresse sur un iPhone et un Android : accueil fluide, page Viano en 3D, page G 63 en repli, barre de réservation accessible au pouce.
Expected: aucune saccade visible, aucun texte coupé à 390 px.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "docs: README et déploiement de test"
```
