# Café Diouan – API REST & Socket.IO (Node / Express)

> Base URL dev : `http://localhost:4000/api` (via proxy Vite `/api` côté frontend).
> Prose en français, identifiants et payloads en anglais.
> Schéma DB : [schema.prisma](../backend/prisma/schema.prisma) — Règles métier : [ARCHITECTURE.md](ARCHITECTURE.md).

---

## 1. Conventions générales

- **Format** : `application/json; charset=utf-8` (sauf `/api/admin/uploads` en `multipart/form-data` et `/api/admin/exports/*` en binaire PDF/XLSX).
- **Dates** : ISO 8601 UTC (`"2026-12-07T18:30:00.000Z"`). Les paramètres de date calendrier (`date`, `from`, `to`) sont au format `YYYY-MM-DD` interprétés dans `CafeSettings.timezone` (`Africa/Casablanca`).
- **Montants** (`Decimal(10,2)`) : sérialisés en `string` (`"15.00"`) ou `null`. **Rappel absolu** : les champs `price`, `unitPrice`, `lineTotal`, `totalAmount` et `totalRevenue` n'existent **que** sous `/api/admin/*`.
- **Pagination** : `?page=1&limit=20` (`limit` max 100). Réponse :
  ```json
  {
    "items": [],
    "pagination": { "page": 1, "limit": 20, "total": 42, "totalPages": 3 }
  }
  ```

### Format d'erreur standard

Toute erreur 4xx/5xx renvoie :
```json
{
  "error": {
    "code": "INVALID_STATUS_TRANSITION",
    "message": "Transition de statut non autorisée.",
    "details": { "from": "COMPLETED", "to": "CANCELLED", "allowed": [] }
  }
}
```
(`details` est optionnel ; `message` est lisible en français pour l'affichage UI.)

Codes d'erreur standards :
- `400` `VALIDATION_ERROR` (Zod, `details.issues`)
- `401` `UNAUTHORIZED`, `TOKEN_EXPIRED`, `INVALID_CREDENTIALS`, `INVALID_REFRESH_TOKEN`
- `403` `FORBIDDEN`, `ACCOUNT_DISABLED`
- `404` `NOT_FOUND`
- `409` `EMAIL_ALREADY_EXISTS`, `CONFLICT`, `INVALID_STATUS_TRANSITION`, `CANCELLATION_NOT_ALLOWED`, `ORDERS_CLOSED`, `TOO_MANY_ACTIVE_ORDERS`
- `422` `ARRIVAL_OUTSIDE_OPENING_HOURS`, `ARRIVAL_TOO_SOON`, `ARRIVAL_TOO_FAR`, `PRODUCT_UNAVAILABLE`, `EMPTY_ORDER`
- `429` `RATE_LIMITED`
- `503` `SPORTS_API_NOT_CONFIGURED`, `AI_SERVICE_UNAVAILABLE`

---

## 2. Authentification & sécurité

- **Access Token** : JWT HS256 (`JWT_ACCESS_SECRET`, durée 15 min) envoyé dans le header :
  `Authorization: Bearer <accessToken>`
  Payload JWT : `{ sub: userId, role: "CLIENT" | "ADMIN" | "SUPER_ADMIN", username, iat, exp }`.
- **Refresh Token** : jeton opaque 48 octets stocké hashé (SHA-256) dans `refresh_tokens`, envoyé dans un cookie `httpOnly` nommé `rt` (`SameSite=Lax`, `Secure` en prod, `Path=/api/auth`, durée 30 jours). Rotation à chaque `POST /api/auth/refresh`.
- **Socket.IO** : le client passe `{ auth: { token: accessToken } }` lors du handshake `io(URL, { auth: { token } })`.
- **Axios (frontend)** : en cas de `401 TOKEN_EXPIRED`, appeler `POST /api/auth/refresh` (avec `withCredentials: true`), mettre à jour l'access token en mémoire et rejouer la requête.

---

## 3. Routes `/api/auth`

### `POST /api/auth/register` (Public)
Crée un compte `CLIENT` + `CustomerProfile`, génère `username` (`firstname.lastname[2..]`), connecte l'utilisateur (cookie `rt` + `accessToken`).
- **Body** :
  ```json
  {
    "firstName": "Mohammed",
    "lastName": "Allaki",
    "email": "mohammed@example.com",
    "password": "Password1",
    "phone": "0612345678",
    "marketingOptIn": false
  }
  ```
- **201 Created** :
  ```json
  {
    "accessToken": "eyJ...",
    "user": {
      "id": "uuid",
      "username": "mohammed.allaki",
      "email": "mohammed@example.com",
      "firstName": "Mohammed",
      "lastName": "Allaki",
      "role": "CLIENT",
      "phone": "0612345678",
      "isActive": true,
      "createdAt": "2026-12-07T15:10:00.000Z"
    }
  }
  ```
- **Erreurs** : `400 VALIDATION_ERROR`, `409 EMAIL_ALREADY_EXISTS`.

### `POST /api/auth/login` (Public)
`identifier` accepte l'email **ou** le `username`.
- **Body** : `{ "identifier": "mohammed.allaki", "password": "Password1" }`
- **200 OK** : `{ "accessToken": "eyJ...", "user": { ... } }` (+ cookie `rt`).
- **Erreurs** : `401 INVALID_CREDENTIALS`, `403 ACCOUNT_DISABLED`.

### `POST /api/auth/refresh` (Public — lit cookie `rt`)
- **200 OK** : `{ "accessToken": "eyJ..." }` (+ nouveau cookie `rt` roté).
- **Erreurs** : `401 INVALID_REFRESH_TOKEN`.

### `POST /api/auth/logout` (Public / Auth optionnel)
Révoque le refresh token courant et efface le cookie `rt`.
- **204 No Content**.

### `GET /api/auth/me` (Auth : tout rôle)
- **200 OK** : `{ "user": { "id": "uuid", "username": "...", "email": "...", "firstName": "...", "lastName": "...", "role": "CLIENT", "phone": "0612345678", "birthDate": null, "marketingOptIn": false, "isActive": true, "createdAt": "..." } }`

### `POST /api/auth/forgot-password` (Public)
Toujours `200 OK` (anti-énumération) si le format email est valide. Crée un `PasswordResetToken` (TTL 1 h) et envoie le lien par email (ou log en dev).
- **Body** : `{ "email": "mohammed@example.com" }`
- **200 OK** : `{ "message": "Si un compte correspond à cette adresse, un lien de réinitialisation a été envoyé." }`

### `POST /api/auth/reset-password` (Public)
Consomme le token, met à jour le mot de passe et révoque tous les `refresh_tokens` de l'utilisateur.
- **Body** : `{ "token": "raw-hex-token", "newPassword": "NewPassword1" }`
- **200 OK** : `{ "message": "Mot de passe réinitialisé avec succès." }`
- **Erreurs** : `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS` (token invalide ou expiré).

---

## 4. Routes publiques `/api/public` (aucune auth, JAMAIS de prix)

### `GET /api/public/settings`
Infos publiques du café (sans clés internes).
- **200 OK** :
  ```json
  {
    "settings": {
      "name": "Café Diouan",
      "logoUrl": null,
      "description": "...",
      "address": "Nahda 1, Rabat",
      "city": "Rabat",
      "mapsUrl": null,
      "latitude": null,
      "longitude": null,
      "phone": null,
      "whatsapp": null,
      "email": null,
      "socials": {},
      "timezone": "Africa/Casablanca",
      "openingHours": { "monday": [{ "open": "08:00", "close": "23:00" }] },
      "homepageContent": {},
      "acceptingOrders": true,
      "orderMinLeadMinutes": 15,
      "orderMaxDaysAhead": 7,
      "maxItemsPerOrder": 30,
      "clientCancelEnabled": true,
      "clientCancelMinMinutesBefore": 30
    }
  }
  ```

### `GET /api/public/categories`
Catégories actives triées par `sortOrder`, avec le nombre de produits disponibles.
- **200 OK** :
  ```json
  {
    "categories": [
      {
        "id": "uuid",
        "name": "Boissons chaudes",
        "slug": "boissons-chaudes",
        "description": null,
        "imageUrl": null,
        "sortOrder": 1,
        "productCount": 5
      }
    ]
  }
  ```

### `GET /api/public/products`
Produits non archivés dont la catégorie est active. **Aucun champ `price`.**
- **Query** : `?categoryId=uuid&categorySlug=...&search=...&availableOnly=true`
- **200 OK** :
  ```json
  {
    "products": [
      {
        "id": "uuid",
        "categoryId": "uuid",
        "categoryName": "Boissons chaudes",
        "categorySlug": "boissons-chaudes",
        "name": "Café noir",
        "slug": "cafe-noir",
        "description": null,
        "imageUrl": null,
        "isAvailable": true,
        "sortOrder": 1
      }
    ]
  }
  ```

### `GET /api/public/availability?date=YYYY-MM-DD`
Créneaux d'arrivée (pas de 15 min) valides pour la date demandée selon `openingHours`, `orderMinLeadMinutes`, `orderMaxDaysAhead`, `acceptingOrders`.
- **200 OK** :
  ```json
  {
    "date": "2026-12-08",
    "timezone": "Africa/Casablanca",
    "isOpen": true,
    "acceptingOrders": true,
    "slots": [
      { "time": "08:00", "arrivalAt": "2026-12-08T07:00:00.000Z" },
      { "time": "08:15", "arrivalAt": "2026-12-08T07:15:00.000Z" }
    ]
  }
  ```

### `GET /api/public/matches`
Matchs en cache (`isHidden = false`). **Jamais inventés.**
- **Query** : `?featured=true&status=SCHEDULED|LIVE|FINISHED&from=YYYY-MM-DD&to=YYYY-MM-DD&limit=20`
- **200 OK** :
  ```json
  {
    "matches": [
      {
        "id": "uuid",
        "externalId": 123456,
        "competition": "Botola Pro",
        "competitionLogo": "https://...",
        "round": "Regular Season - 12",
        "homeTeam": "AS FAR",
        "homeTeamLogo": "https://...",
        "awayTeam": "Raja Casablanca",
        "awayTeamLogo": "https://...",
        "kickoffAt": "2026-12-08T19:00:00.000Z",
        "status": "SCHEDULED",
        "statusShort": "NS",
        "elapsed": null,
        "homeScore": null,
        "awayScore": null,
        "isFeatured": true,
        "announcement": "Diffusion sur grand écran !"
      }
    ]
  }
  ```

---

## 5. Routes client (Auth : `CLIENT` uniquement sauf mention contraire)

### Commandes `/api/orders` (Auth : `CLIENT`, sauf note)

#### `POST /api/orders` (`CLIENT`)
Crée une pré-commande (`PENDING`). Vérifie horaires, lead time, max 3 commandes actives, disponibilité produits, snapshot items. Émet `order:new` aux admins. **Aucun prix retourné.**
- **Body** :
  ```json
  {
    "arrivalAt": "2026-12-08T18:30:00.000Z",
    "partySize": 2,
    "clientNote": "Table près de l'écran si possible",
    "items": [
      { "productId": "uuid", "quantity": 2, "note": "Peu sucré" }
    ]
  }
  ```
- **201 Created** :
  ```json
  {
    "order": {
      "id": "uuid",
      "code": "DIO-20261208-0001",
      "status": "PENDING",
      "arrivalAt": "2026-12-08T18:30:00.000Z",
      "partySize": 2,
      "clientNote": "Table près de l'écran si possible",
      "statusReason": null,
      "match": null,
      "canCancel": true,
      "items": [
        {
          "id": "uuid",
          "productId": "uuid",
          "productName": "Thé marocain",
          "categoryName": "Boissons chaudes",
          "quantity": 2,
          "note": "Peu sucré"
        }
      ],
      "createdAt": "2026-12-07T15:20:00.000Z"
    }
  }
  ```

#### `GET /api/orders/my` (`CLIENT`)
- **Query** : `?status=PENDING&page=1&limit=20`
- **200 OK** : `{ "items": [ /* même shape sans prix */ ], "pagination": { ... } }`

#### `GET /api/orders/:id` (`CLIENT` propriétaire uniquement)
- **200 OK** : `{ "order": { ... , "statusHistory": [{ "fromStatus": null, "toStatus": "PENDING", "actorType": "CLIENT", "reason": null, "createdAt": "..." }] } }`

#### `POST /api/orders/:id/cancel` (`CLIENT` propriétaire uniquement)
Annule la commande si `PENDING` + `clientCancelEnabled` + délai respecté (`CANCELLATION_NOT_ALLOWED` sinon).
- **Body** : `{ "reason": "Changement de programme" }` (optionnel)
- **200 OK** : `{ "order": { ... "status": "CANCELLED", "canCancel": false } }`

### Profil `/api/profile` (Auth : tout rôle connecté pour password, `CLIENT` pour profile)

#### `PATCH /api/profile` (`CLIENT`)
- **Body** : `{ "firstName"?, "lastName"?, "phone"?, "birthDate"?, "marketingOptIn"? }` (le `username` n'est **pas** modifié automatiquement lors d'un changement de nom pour préserver les identifiants existants).
- **200 OK** : `{ "user": { ... } }`

#### `POST /api/profile/change-password` (tout rôle connecté)
- **Body** : `{ "currentPassword": "...", "newPassword": "..." }`
- **200 OK** : `{ "message": "Mot de passe modifié." }`

### Notifications `/api/notifications` (Auth : tout rôle connecté)

#### `GET /api/notifications`
- **Query** : `?unreadOnly=true&page=1&limit=20`
- **200 OK** : `{ "items": [{ "id": "uuid", "type": "ORDER_ACCEPTED", "title": "...", "message": "...", "data": { "orderId": "uuid", "orderCode": "DIO-...", "status": "ACCEPTED" }, "readAt": null, "createdAt": "..." }], "unreadCount": 2, "pagination": { ... } }`

#### `PATCH /api/notifications/:id/read`
- **200 OK** : `{ "notification": { ... "readAt": "..." } }`

#### `POST /api/notifications/read-all`
- **200 OK** : `{ "updated": 4 }`

### Recommandations client `/api/recommendations/me` (`CLIENT`)
Proxy vers l'IA (`GET /recommendations/{userId}`), filtré sur les produits actifs/disponibles et **sans aucun prix**.
- **200 OK** :
  ```json
  {
    "status": "ok",
    "items": [
      {
        "productId": "uuid",
        "name": "Café crème",
        "categoryName": "Boissons chaudes",
        "imageUrl": null,
        "score": 0.87,
        "reason": "Souvent commandé avec Café noir"
      }
    ]
  }
  ```
  Ou si historique insuffisant / IA indisponible en fallback propre : `{ "status": "insufficient_data", "message": "Pas encore assez d'historique pour personnaliser vos recommandations.", "items": [] }`.

---

## 6. Routes Admin `/api/admin` (Auth : `ADMIN` ou `SUPER_ADMIN`)

> Seules ces routes exposent les prix (`price`, `unitPrice`, `lineTotal`, `totalAmount`) et les statistiques financières.

### Commandes
- `GET /api/admin/orders` — Query : `?status=PENDING&date=YYYY-MM-DD&from=YYYY-MM-DD&to=YYYY-MM-DD&search=DIO-|(nom/username)&page=1&limit=20`
  - Réponse paginée ; chaque commande inclut `client: { id, username, firstName, lastName, phone }`, `items` (avec `unitPrice`, `lineTotal`), `totalAmount`.
- `GET /api/admin/orders/:id` — Détail complet + `statusHistory` + `client`.
- `PATCH /api/admin/orders/:id/status` — Body : `{ "status": "ACCEPTED" | "REFUSED" | "PREPARING" | "READY" | "COMPLETED" | "CANCELLED", "reason"?: "..." }`.
  - Valide la transition via `ORDER_TRANSITIONS`, met à jour `Order`, écrit `OrderStatusHistory`, crée `Notification` client, émet Socket.IO `order:status` + `notification`.
  - Réponse `200 OK` : `{ "order": { ... } }`.

### Catégories
- `GET /api/admin/categories` — Toutes (actives et inactives).
- `POST /api/admin/categories` — Body : `{ "name", "description"?, "imageUrl"?, "sortOrder"?, "isActive"? }`. `201`.
- `PATCH /api/admin/categories/:id` — Mise à jour partielle. `200`.
- `DELETE /api/admin/categories/:id` — Supprime si aucun produit rattaché, sinon `409 CONFLICT` (désactiver via `isActive: false`).

### Produits
- `GET /api/admin/products` — Query : `?categoryId=&includeArchived=false&search=`. Inclut `price` (`string | null`).
- `POST /api/admin/products` — Body : `{ "categoryId", "name", "description"?, "imageUrl"?, "price"?: number | string | null, "isAvailable"?, "sortOrder"? }`. `201`.
- `PATCH /api/admin/products/:id` — Mise à jour partielle (y compris `price: null` pour effacer un prix). `200`.
- `DELETE /api/admin/products/:id` — Soft delete (`isArchived = true`, `isAvailable = false`) s'il existe des `OrderItem` liés, sinon suppression physique. `200`.

### Uploads
- `POST /api/admin/uploads` — `multipart/form-data` champ `file` (image `jpeg|png|webp`, ≤ 5 Mo).
  - **201 Created** : `{ "url": "/uploads/abc123.webp", "filename": "abc123.webp", "size": 102400, "mimeType": "image/webp" }`

### Clients
- `GET /api/admin/customers` — Query : `?search=&isActive=&page=1&limit=20`.
  - Inclut pour chaque client : `id, username, email, firstName, lastName, phone, isActive, createdAt, lastLoginAt`, et agrégats calculés (`ordersCount`, `completedOrdersCount`, `totalSpent` = somme `totalAmount` des commandes COMPLETED non null, `lastOrderAt`).
- `GET /api/admin/customers/:id` — Profil complet + `notes` internes + 20 dernières commandes + top produits commandés.
- `PATCH /api/admin/customers/:id` — Body : `{ "isActive"?, "notes"? }` (activer/désactiver ou noter un client).

### Matchs
- `GET /api/admin/matches` — Tous les matchs (y compris `isHidden=true`), avec pagination/filtres (`?from=&to=&competitionId=&isHidden=&isFeatured=`).
- `POST /api/admin/matches/sync` — Déclenche une synchro API-Football immédiate.
  - **200 OK** : `{ "log": { "id": "uuid", "fetched": 12, "upserted": 12, "success": true, "startedAt": "...", "finishedAt": "..." } }`
  - **503** si `API_FOOTBALL_KEY` absent.
- `PATCH /api/admin/matches/:id` — Body : `{ "isFeatured"?, "isHidden"?, "announcement"?: string | null }`. `200`.

### Paramètres du café
- `GET /api/admin/settings` — Ligne `CafeSettings` complète (y compris `followedLeagues`).
- `PATCH /api/admin/settings` — Mise à jour partielle validée par Zod (notamment `openingHours`, `clientCancelEnabled`, `clientCancelMinMinutesBefore`, `followedLeagues`, `homepageContent`).

### Statistiques & Analytics
Filtre de période commun aux routes `/stats/*` :
`?period=today|week|month|year|custom&from=YYYY-MM-DD&to=YYYY-MM-DD`
(`custom` exige `from` et `to` ; par défaut `period=month`).

- `GET /api/admin/stats/dashboard`
  - **200 OK** :
    ```json
    {
      "period": { "key": "month", "from": "2026-12-01", "to": "2026-12-31", "timezone": "Africa/Casablanca" },
      "kpis": {
        "totalOrders": 124,
        "pendingOrders": 3,
        "completedOrders": 98,
        "cancelledOrders": 12,
        "refusedOrders": 5,
        "acceptanceRate": 0.89,
        "newCustomers": 18,
        "totalRevenue": "2450.00",
        "pricedCompletedOrders": 90,
        "pricedOrdersRatio": 0.918
      },
      "ordersByStatus": { "PENDING": 3, "ACCEPTED": 4, "PREPARING": 2, "READY": 0, "COMPLETED": 98, "REFUSED": 5, "CANCELLED": 12 },
      "ordersOverTime": [{ "date": "2026-12-01", "orders": 8, "completed": 7, "revenue": "180.00" }],
      "topProducts": [{ "productId": "uuid", "productName": "Café noir", "quantity": 64, "revenue": "640.00" }],
      "peakHours": [{ "hour": 18, "orders": 22 }]
    }
    ```
    *(Si aucun produit n'a de prix, `totalRevenue` est `null` et `pricedOrdersRatio` vaut `0`.)*

- `GET /api/admin/stats/analytics`
  - Données détaillées par jour de semaine, catégorie, taux d'annulation, impact des matchs (commandes avec `matchId != null` vs sans).

### Exports
- `GET /api/admin/exports/orders.xlsx?period=...&from=&to=&status=`
  - Content-Type `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, `Content-Disposition: attachment; filename="commandes-diouan-YYYYMMDD.xlsx"`.
- `GET /api/admin/exports/orders.pdf?period=...&from=&to=&status=`
  - Content-Type `application/pdf`, `Content-Disposition: attachment; filename="rapport-diouan-YYYYMMDD.pdf"`.

### Proxy IA `/api/admin/ai/*`
Toutes ces routes appellent `ai-service` avec `X-Internal-Key` et relaient le JSON (y compris `status: "insufficient_data"`).
- `POST /api/admin/ai/forecast/train` → `POST /forecast/train`
- `GET /api/admin/ai/forecast/demand?days=7&productId=` → `GET /forecast/demand`
- `GET /api/admin/ai/insights/customers` → `GET /insights/customers`
- `GET /api/admin/ai/insights/associations?minSupport=0.05` → `GET /insights/associations`
- `GET /api/admin/ai/insights/match-impact` → `GET /insights/match-impact`

### Gestion des admins (`SUPER_ADMIN` uniquement)
- `GET /api/admin/users` — Liste les utilisateurs `ADMIN` / `SUPER_ADMIN`.
- `POST /api/admin/users` — Crée un `ADMIN` (`firstName`, `lastName`, `email`, `password`).
- `PATCH /api/admin/users/:id` — Active/désactive (`isActive`) un `ADMIN` (interdit de se désactiver soi-même).

---

## 7. Événements Socket.IO

### Connexion & rooms
- Connexion avec `{ auth: { token: "<JWT access token>" } }`.
- Le serveur vérifie le JWT et que `user.isActive === true`, sinon rejette la connexion (`Authentication error`).
- À la connexion :
  - Chaque utilisateur rejoint la room `user:${user.id}`.
  - Si `user.role` ∈ `{ "ADMIN", "SUPER_ADMIN" }`, il rejoint aussi la room `admins`.

### Événements émis par le serveur

| Événement | Room cible | Payload |
|---|---|---|
| `order:new` | `admins` | `{ "orderId": "uuid", "code": "DIO-20261208-0001", "client": { "id": "uuid", "username": "mohammed.allaki", "firstName": "Mohammed", "lastName": "Allaki" }, "arrivalAt": "2026-12-08T18:30:00.000Z", "itemsCount": 2, "message": "Nouvelle commande de Mohammed Allaki" }` |
| `order:status` | `user:{clientId}` **et** `admins` | `{ "orderId": "uuid", "code": "DIO-20261208-0001", "fromStatus": "PENDING", "toStatus": "ACCEPTED", "reason": null, "actorType": "ADMIN", "updatedAt": "2026-12-07T15:25:00.000Z" }` |
| `notification` | `user:{userId}` (client ou chaque admin) | `{ "id": "uuid", "type": "ORDER_ACCEPTED", "title": "Commande acceptée", "message": "Votre commande DIO-20261208-0001 est acceptée...", "data": { "orderId": "uuid", "orderCode": "DIO-20261208-0001", "status": "ACCEPTED" }, "createdAt": "..." }` |

> Note : `order:new.message` doit respecter exactement le format `"Nouvelle commande de {firstName} {lastName}"`.
