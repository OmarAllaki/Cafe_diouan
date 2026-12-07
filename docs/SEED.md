# Café Diouan – Spécification du Seed (`backend/prisma/seed.ts`)

> Le seed doit être **idempotent** (`upsert`) : il peut être relancé plusieurs fois sans créer de doublons ni écraser les modifications faites par l'admin.
> **Règle stricte** : aucun prix inventé (`price: null`), aucune commande fictive, aucun match fictif, aucun client fictif.

---

## 1. Rôles (`roles`)

Upsert sur `name` :
- `CLIENT` — Client du café (pré-commandes)
- `ADMIN` — Gérant / équipe du café
- `SUPER_ADMIN` — Administrateur principal (gestion des comptes admin incluse)

---

## 2. Paramètres du café (`cafe_settings`, `id = 1`)

Créer uniquement si la ligne `id = 1` n'existe pas (`upsert` avec `update: {}`) :
- `name`: `"Café Diouan"`
- `address`: `"Nahda 1, Rabat"`
- `city`: `"Rabat"`
- `timezone`: `"Africa/Casablanca"`
- `acceptingOrders`: `true`
- `orderMinLeadMinutes`: `15`
- `orderMaxDaysAhead`: `7`
- `maxItemsPerOrder`: `30`
- `clientCancelEnabled`: `true`
- `clientCancelMinMinutesBefore`: `30`
- `openingHours`: par défaut `08:00`–`23:00` du lundi au dimanche (`[{ "open": "08:00", "close": "23:00" }]`), modifiable à tout moment par l'admin.
- `followedLeagues`: `[]` (ou les ligues configurées par l'admin)
- `homepageContent`:
  ```json
  {
    "heroTitle": "Café Diouan — Nahda 1, Rabat",
    "heroSubtitle": "Pré-commandez vos boissons et retrouvez-les prêtes à votre arrivée.",
    "about": "Votre café de quartier à Nahda 1, Rabat. Boissons chaudes, jus frais et diffusion des grands matchs.",
    "highlights": [],
    "gallery": []
  }
  ```

---

## 3. Compte administrateur initial (`users`)

Lu depuis les variables d'environnement :
- `SEED_ADMIN_EMAIL` (obligatoire pour créer l'admin ; si absent, logger un avertissement et passer)
- `SEED_ADMIN_PASSWORD` (obligatoire si email fourni, hashé avec bcrypt cost 12)
- `SEED_ADMIN_FIRST_NAME` (défaut `"Admin"`)
- `SEED_ADMIN_LAST_NAME` (défaut `"Diouan"`)

Créer l'utilisateur avec le rôle `SUPER_ADMIN`, `isActive: true`, et `username` généré via le helper `generateUsername(firstName, lastName)` (ex. `admin.diouan`). Idempotent sur `email` (`upsert` avec `update: {}`).

---

## 4. Catégories & Produits initiaux (`categories`, `products`)

Toutes les entrées ont `price: null`, `isAvailable: true`, `isArchived: false`.
Upsert sur `slug` (`update: {}` pour ne jamais écraser les prix ou libellés modifiés ensuite par l'admin).

### 1. `Boissons chaudes` (`slug: "boissons-chaudes"`, `sortOrder: 1`)
1. `Café noir` (`slug: "cafe-noir"`, `sortOrder: 1`)
2. `Café crème` (`slug: "cafe-creme"`, `sortOrder: 2`)
3. `Thé marocain` (`slug: "the-marocain"`, `sortOrder: 3`)
4. `Thé chamali` (`slug: "the-chamali"`, `sortOrder: 4`)
5. `Lait au chocolat` (`slug: "lait-au-chocolat"`, `sortOrder: 5`)

### 2. `Jus` (`slug: "jus"`, `sortOrder: 2`)
1. `Jus d'orange` (`slug: "jus-d-orange"`, `sortOrder: 1`)
2. `Jus de banane` (`slug: "jus-de-banane"`, `sortOrder: 2`)
3. `Jus d'avocat` (`slug: "jus-d-avocat"`, `sortOrder: 3`)
4. `Jus de pomme` (`slug: "jus-de-pomme"`, `sortOrder: 4`)
5. `Panaché` (`slug: "panache"`, `sortOrder: 5`)

### 3. `Boissons froides` (`slug: "boissons-froides"`, `sortOrder: 3`)
1. `Soda` (`slug: "soda"`, `sortOrder: 1`)
2. `Oulmes` (`slug: "oulmes"`, `sortOrder: 2`)
3. `Eau minérale` (`slug: "eau-minerale"`, `sortOrder: 3`)
