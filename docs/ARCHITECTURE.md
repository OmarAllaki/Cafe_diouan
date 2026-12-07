# Café Diouan – Architecture

> Source unique de vérité pour les 4 équipes (backend, frontend, ai-service, intégration).
> Prose en français, identifiants en anglais. Contrats détaillés : [API.md](API.md), [AI_API.md](AI_API.md), schéma : [schema.prisma](../backend/prisma/schema.prisma), seed : [SEED.md](SEED.md).

## 1. Le produit

Café Diouan (Nahda 1, Rabat) propose une plateforme de **pré-commande** : le client choisit ses produits, une **date** et une **heure d'arrivée**, puis vient au café. **Pas de livraison, pas de paiement en ligne.** Le café accepte ou refuse la commande ; le client est notifié en temps réel.

Principes non négociables :

1. **Aucune donnée inventée** : pas de prix, pas de matchs, pas de chiffres commerciaux, pas de prédictions fabriquées. Si une donnée manque → `null` / état vide / réponse `insufficient_data`.
2. **Les prix sont internes** : ils n'apparaissent dans **aucune** réponse d'endpoint public ou client (ni produit, ni commande, ni recommandation). Seuls les endpoints `/api/admin/*` les renvoient.
3. **Matchs = API-Football uniquement**, mis en cache dans `matches`. Sans clé API → liste vide, jamais de données fictives.
4. Le service IA Python n'est **jamais** appelé par le navigateur, uniquement par l'API Node.

## 2. Vue d'ensemble

```mermaid
flowchart LR
  Browser["React SPA (Vite) :5173"] -- "REST /api + JWT Bearer" --> API["Express API (Node 22) :4000"]
  Browser <-- "Socket.IO (auth JWT)" --> API
  API -- Prisma --> DB[("PostgreSQL 16 :5432")]
  API -- "HTTP + X-Internal-Key" --> AI["FastAPI (Python 3.13) :8000"]
  AI -- "SQL lecture seule" --> DB
  API -- "HTTPS x-apisports-key" --> SPORTS["API-Football v3"]
  API -- "SMTP (optionnel)" --> MAIL["Serveur mail"]
```

| Composant | Techno | Port dev | Dossier |
|---|---|---|---|
| Frontend | Vite + React 19 + TS + Tailwind v4, react-router-dom 7, axios, socket.io-client, recharts, lucide-react, react-hot-toast | 5173 | `frontend/` |
| API | Node 22, Express 5, TypeScript, Prisma 6, Socket.IO 4, zod, jsonwebtoken, bcrypt, multer, node-cron, exceljs, pdfkit, nodemailer | 4000 | `backend/` |
| IA | Python 3.13, FastAPI, uvicorn, SQLAlchemy 2 + psycopg 3 (lecture seule), pandas, scikit-learn, statsmodels (optionnel) | 8000 | `ai-service/` |
| DB | PostgreSQL 16 (docker-compose) | 5432 | `docker-compose.yml` |

Le frontend utilise le proxy Vite (`/api`, `/socket.io`, `/uploads` → `http://localhost:4000`) en dev ; `VITE_API_URL` permet de pointer ailleurs en prod.

## 3. Arborescence cible

### 3.1 Racine
```
Cafe_diouan/
├── docker-compose.yml        # postgres (+ adminer optionnel)
├── .gitignore
├── README.md
├── docs/                     # ARCHITECTURE.md, API.md, AI_API.md, SEED.md
├── database/                 # scripts SQL utilitaires éventuels (backups, vues)
├── backend/
├── frontend/
└── ai-service/
```

### 3.2 backend/
```
backend/
├── package.json              # scripts: dev (tsx watch), build (tsc), start, prisma:migrate, prisma:seed, test
├── tsconfig.json
├── .env.example
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts               # cf. docs/SEED.md
├── uploads/                  # fichiers uploadés (gitignored), servis sur /uploads
└── src/
    ├── server.ts             # http server + Socket.IO + cron
    ├── app.ts                # express app, middlewares, routes, error handler
    ├── config/env.ts         # lecture/validation env (zod)
    ├── lib/                  # prisma.ts, logger.ts, jwt.ts, password.ts, time.ts (TZ Casablanca), mailer.ts
    ├── middlewares/          # auth.ts (requireAuth, requireRole), validate.ts, error.ts, rateLimit.ts, upload.ts
    ├── socket/               # index.ts (auth handshake, rooms), emitters.ts
    ├── modules/
    │   ├── auth/             # routes, controller, service, schemas (zod)
    │   ├── settings/
    │   ├── categories/
    │   ├── products/
    │   ├── orders/           # service = state machine + règles métier
    │   ├── notifications/
    │   ├── customers/
    │   ├── matches/          # apiFootball.client.ts, sync.service.ts, cron
    │   ├── stats/            # dashboard, analytics
    │   ├── exports/          # xlsx (exceljs), pdf (pdfkit)
    │   ├── uploads/
    │   └── ai/               # client HTTP vers ai-service + cache Prediction
    ├── serializers/          # toPublicProduct, toClientOrder, toAdminOrder… (SEUL endroit qui décide si price sort)
    └── utils/                # username.ts, orderCode.ts, openingHours.ts, period.ts
```

### 3.3 frontend/
```
frontend/src/
├── main.tsx, App.tsx         # router
├── services/                 # api.ts (axios + interceptors refresh), socket.ts, auth.service.ts, orders.service.ts…
├── types/                    # types partagés reflétant docs/API.md (api.ts)
├── hooks/                    # useAuth, useCart, useSocket, useSettings
├── context/                  # AuthContext, CartContext (panier en localStorage), SettingsContext
├── layouts/                  # ClientLayout.tsx, AdminLayout.tsx
├── components/common|client|admin/
├── pages/
│   ├── client/               # Home, Menu, Cart, Checkout, Location, Matches, Login, Register,
│   │                         # ForgotPassword, ResetPassword, MyOrders, OrderDetail, Profile, Notifications
│   └── admin/                # Dashboard, Orders, OrderDetail, Products, Categories, Customers,
│                             # Matches, Settings, Analytics, AIInsights
└── routes/                   # ProtectedRoute (rôle), AdminRoute
```
(Le dossier existant `src/admin/Dashboard.tsx` peut être déplacé vers `pages/admin/`.)

### 3.4 ai-service/
```
ai-service/
├── requirements.txt
├── .env.example
└── app/
    ├── main.py               # FastAPI, middleware X-Internal-Key, /health
    ├── config.py             # pydantic-settings
    ├── db.py                 # engine SQLAlchemy, session read-only
    ├── data/loaders.py       # requêtes SQL -> pandas DataFrames
    ├── routers/              # forecast.py, insights.py, recommendations.py
    ├── models/               # forecasting.py, segmentation.py, associations.py, match_impact.py, recommender.py
    ├── schemas.py            # modèles pydantic des réponses
    └── thresholds.py         # seuils minimum d'historique (cf. AI_API.md §4)
```

## 4. Rôles et permissions

Rôles stockés dans la table `roles` (`RoleName`: `CLIENT`, `ADMIN`, `SUPER_ADMIN`). Un utilisateur a exactement un rôle. `SUPER_ADMIN` ⊇ `ADMIN`.

| Action | Visiteur | CLIENT | ADMIN | SUPER_ADMIN |
|---|:-:|:-:|:-:|:-:|
| Voir accueil, infos café, horaires, carte, menu (sans prix), matchs visibles | ✅ | ✅ | ✅ | ✅ |
| S'inscrire / se connecter / mot de passe oublié | ✅ | – | – | – |
| Créer une commande | ❌ | ✅ | ❌ | ❌ |
| Voir ses commandes / notifications / profil | ❌ | ✅ (les siennes) | – | – |
| Annuler sa commande (PENDING + règle CafeSettings) | ❌ | ✅ | – | – |
| Recommandations personnalisées | ❌ | ✅ | – | – |
| Voir toutes les commandes, changer leur statut | ❌ | ❌ | ✅ | ✅ |
| Voir/éditer les prix, produits, catégories, uploads | ❌ | ❌ | ✅ | ✅ |
| Voir clients (liste, détails, historique) | ❌ | ❌ | ✅ | ✅ |
| Activer/désactiver un compte client | ❌ | ❌ | ✅ | ✅ |
| Matchs : sync, mise en avant, masquer, annonce | ❌ | ❌ | ✅ | ✅ |
| Statistiques, analytics, exports PDF/XLSX, IA | ❌ | ❌ | ✅ | ✅ |
| Modifier les paramètres du café (CafeSettings) | ❌ | ❌ | ✅ | ✅ |
| Créer / désactiver des comptes ADMIN | ❌ | ❌ | ❌ | ✅ |

Middleware : `requireAuth` (JWT valide + `isActive`), `requireRole('ADMIN')` accepte ADMIN **et** SUPER_ADMIN ; `requireRole('SUPER_ADMIN')` uniquement SUPER_ADMIN. Les admins ne passent pas de commandes (403 `FORBIDDEN`).

## 5. Workflow de commande

### 5.1 Parcours
1. Le client parcourt le menu (sans prix), remplit un panier (localStorage).
2. Checkout : il choisit date + heure d'arrivée (créneaux de 15 min proposés via `GET /api/public/availability?date=`), nombre de personnes (optionnel), note.
3. `POST /api/orders` → commande `PENDING`, items **snapshot** (nom, catégorie, prix interne), code `DIO-YYYYMMDD-XXXX`.
4. L'API émet `order:new` dans la room `admins` (« Nouvelle commande de {firstName} {lastName} ») + crée une `Notification` `ORDER_NEW` pour chaque admin actif.
5. L'admin accepte ou refuse (motif optionnel) → `Notification` client + événements `order:status` et `notification` dans la room `user:{clientId}`.
6. L'admin fait avancer : PREPARING → READY → COMPLETED (client arrivé et servi).

### 5.2 Machine à états

```mermaid
stateDiagram-v2
  [*] --> PENDING: client crée
  PENDING --> ACCEPTED: admin
  PENDING --> REFUSED: admin (motif optionnel)
  PENDING --> CANCELLED: client (règle) / admin
  ACCEPTED --> PREPARING: admin
  ACCEPTED --> READY: admin
  ACCEPTED --> CANCELLED: admin
  PREPARING --> READY: admin
  PREPARING --> CANCELLED: admin
  READY --> COMPLETED: admin
  READY --> CANCELLED: admin (client absent)
  REFUSED --> [*]
  CANCELLED --> [*]
  COMPLETED --> [*]
```

Table de transitions (à implémenter telle quelle dans `orders/service`, constante `ORDER_TRANSITIONS`) :

| De \ Vers | ACCEPTED | REFUSED | PREPARING | READY | COMPLETED | CANCELLED |
|---|---|---|---|---|---|---|
| PENDING | ADMIN | ADMIN | – | – | – | CLIENT\*, ADMIN |
| ACCEPTED | – | – | ADMIN | ADMIN | – | ADMIN |
| PREPARING | – | – | – | ADMIN | – | ADMIN |
| READY | – | – | – | – | ADMIN | ADMIN |
| REFUSED, CANCELLED, COMPLETED | états terminaux – aucune transition | | | | | |

\* Annulation client autorisée seulement si **toutes** les conditions : statut `PENDING`, `CafeSettings.clientCancelEnabled = true`, et `now <= arrivalAt - clientCancelMinMinutesBefore` minutes. Sinon 409 `CANCELLATION_NOT_ALLOWED`.

Effets de bord de chaque transition (dans une transaction) :
- mise à jour `orders.status` + horodatage (`acceptedAt`, `readyAt`, `completedAt`, `cancelledAt`) ; `statusReason` pour REFUSED/CANCELLED ;
- insertion `order_status_history` (`fromStatus`, `toStatus`, `actorType`, `actorId`, `reason`) ;
- `Notification` pour le client si l'acteur est admin (types `ORDER_ACCEPTED`, `ORDER_REFUSED`, `ORDER_PREPARING`, `ORDER_READY`, `ORDER_COMPLETED`, `ORDER_CANCELLED`) ; si le client annule → Notification `ORDER_CANCELLED` pour les admins ;
- émissions Socket.IO (cf. API.md §6).
- Transition invalide → 409 `INVALID_STATUS_TRANSITION` avec `details: { from, to, allowed: [...] }`.

Messages client (français) :
| Statut | Titre | Message |
|---|---|---|
| ACCEPTED | Commande acceptée | Votre commande {code} est acceptée. Nous vous attendons le {date} à {heure}. |
| REFUSED | Commande refusée | Votre commande {code} a été refusée.{ Motif : …} |
| PREPARING | Commande en préparation | Votre commande {code} est en cours de préparation. |
| READY | Commande prête | Votre commande {code} est prête, à tout de suite ! |
| COMPLETED | Merci ! | Merci pour votre visite au Café Diouan. |
| CANCELLED | Commande annulée | Votre commande {code} a été annulée.{ Motif : …} |

## 6. Règles métier

### 6.1 Horaires d'ouverture
- Fuseau : `CafeSettings.timezone` (`Africa/Casablanca`). Toutes les dates stockées en UTC ; conversions avec une lib TZ (`date-fns-tz` ou `luxon`).
- Format `openingHours` :
  ```json
  {
    "monday":    [{ "open": "07:00", "close": "23:30" }],
    "tuesday":   [{ "open": "07:00", "close": "23:30" }],
    "wednesday": [{ "open": "07:00", "close": "23:30" }],
    "thursday":  [{ "open": "07:00", "close": "23:30" }],
    "friday":    [{ "open": "07:00", "close": "12:00" }, { "open": "14:00", "close": "23:30" }],
    "saturday":  [{ "open": "07:00", "close": "01:00" }],
    "sunday":    []
  }
  ```
  (Exemple de format uniquement — les vrais horaires sont saisis par l'admin. Le seed met un horaire par défaut 08:00–23:00 tous les jours, à faire confirmer.) `[]` = fermé. `close <= open` = l'intervalle se termine le lendemain (l'heure 00:30 d'un samedi soir appartient à l'intervalle du samedi).
- `arrivalAt` valide si : dans un intervalle d'ouverture (début inclus, et au plus 15 min avant la fermeture), `>= now + orderMinLeadMinutes`, `<= now + orderMaxDaysAhead jours`, et `acceptingOrders = true`. Sinon 422 `ARRIVAL_OUTSIDE_OPENING_HOURS` / `ARRIVAL_TOO_SOON` / `ARRIVAL_TOO_FAR` / 409 `ORDERS_CLOSED`.
- Fonction partagée `utils/openingHours.ts` : `isOpenAt(date, settings)`, `getSlots(date, settings, stepMinutes=15)`.

### 6.2 Commandes
- 1 à `maxItemsPerOrder` unités au total, quantité par ligne 1–50, produits `isAvailable && !isArchived` et catégorie active, sinon 422 `PRODUCT_UNAVAILABLE` (`details.productIds`).
- Lignes dupliquées du même produit fusionnées.
- **Snapshot** : `productName`, `categoryName`, `unitPrice` (= `Product.price`, peut être `null`), `lineTotal`, `totalAmount` (`null` si un prix manque). Modifier un produit ensuite n'altère jamais les anciennes commandes.
- Un client a au plus **3 commandes actives** (PENDING/ACCEPTED/PREPARING/READY) simultanément → 409 `TOO_MANY_ACTIVE_ORDERS`.
- `matchId` : renseigné automatiquement si un match non masqué a son coup d'envoi dans la fenêtre `[arrivalAt - 2h, arrivalAt + 1h]` (le plus proche).
- Code : `DIO-YYYYMMDD-XXXX` (date d'arrivée locale, séquence quotidienne ; générer dans la transaction avec retry sur violation d'unicité).

### 6.3 Prix (interne)
- Seuls les sérialiseurs `toAdmin*` incluent `price`, `unitPrice`, `lineTotal`, `totalAmount`. Les sérialiseurs `toPublicProduct` / `toClientOrder` **n'ont pas** ces clés (ni `null`). Test automatisé recommandé : aucune réponse hors `/api/admin` ne contient la clé `price`/`unitPrice`/`lineTotal`/`totalAmount`.
- Les Decimal sont sérialisés en **string** (`"15.00"`) ou `null`.
- Le chiffre d'affaires dans les stats ne compte que les commandes `COMPLETED` dont `totalAmount` n'est pas null ; la réponse indique la couverture (`pricedOrdersRatio`). Aucun montant estimé.

### 6.4 Comptes
- Inscription : `firstName`, `lastName`, `email`, `password` (≥ 8 caractères, au moins une lettre et un chiffre), `phone` optionnel (format marocain `^(\+212|0)[5-7]\d{8}$`).
- **Username** généré : `slug(firstName) + "." + slug(lastName)` — minuscules, accents retirés (NFD), espaces/tirets/apostrophes supprimés, uniquement `[a-z0-9]`. Si pris : suffixe numérique à partir de 2 (`mohammed.allaki`, `mohammed.allaki2`, `mohammed.allaki3`…). Calcul : chercher les usernames `LIKE base%` correspondant à `^base(\d+)?$`, prendre max+1 ; retry en cas de conflit d'unicité. Retourné à l'inscription.
- Login avec `identifier` = email **ou** username + mot de passe. Mots de passe bcrypt (cost 12).
- Mot de passe oublié : réponse toujours 200 (pas d'énumération) ; token aléatoire 32 octets, stocké hashé SHA-256, valable 1 h, usage unique ; lien `${FRONTEND_URL}/reset-password?token=…` envoyé par SMTP, ou loggé en console si SMTP non configuré (dev). Réinitialisation → révoque tous les refresh tokens.
- Compte `isActive=false` → 403 `ACCOUNT_DISABLED` au login et sur toute requête authentifiée.

### 6.5 Matchs (API-Football)
- Client `https://v3.football.api-sports.io` avec header `x-apisports-key: API_FOOTBALL_KEY`.
- Sync : `GET /fixtures?league={id}&season={season}&from={today}&to={today+N}` pour chaque ligue de `CafeSettings.followedLeagues`, `N = SPORTS_SYNC_DAYS_AHEAD` (7). Upsert par `externalId` ; les flags admin (`isFeatured`, `isHidden`, `announcement`) ne sont **jamais** écrasés par la sync. Cron `SPORTS_SYNC_CRON` (défaut toutes les 3 h) + rafraîchissement live toutes les 2 min uniquement s'il y a un match LIVE ou démarrant dans l'heure (respect du quota gratuit 100 req/jour). Chaque sync journalisée dans `sports_sync_logs`.
- Sans `API_FOOTBALL_KEY` : la sync renvoie 503 `SPORTS_API_NOT_CONFIGURED`, l'endpoint public renvoie les matchs déjà en cache (souvent `[]`). **Aucun match n'est créé à la main ni inventé.**
- Mapping statut : NS/TBD→SCHEDULED ; 1H/HT/2H/ET/BT/P/LIVE/INT/SUSP→LIVE ; FT/AET/PEN→FINISHED ; PST→POSTPONED ; CANC/ABD/AWD/WO→CANCELLED ; autre→UNKNOWN.

### 6.6 Notifications
- Toujours : ligne `notifications` **puis** émission Socket.IO `notification` (le client hors ligne la retrouve via `GET /api/notifications`).

### 6.7 IA
- Node appelle le service IA (timeout 15 s, header `X-Internal-Key`). Si indisponible → 503 `AI_SERVICE_UNAVAILABLE`. Les réponses `insufficient_data` sont relayées telles quelles (HTTP 200) et affichées comme « Pas encore assez de données » côté UI. Les réponses `ok` peuvent être mises en cache dans `predictions` (TTL 6 h pour les insights, 24 h pour la prévision).

## 7. Sécurité
- JWT access token (HS256, `JWT_ACCESS_SECRET`, 15 min) dans `Authorization: Bearer <token>`. Refresh token opaque (cookie httpOnly `rt`, `SameSite=Lax`, `Secure` en prod, `Path=/api/auth`, 30 jours) avec rotation. Détails : API.md §2.
- `helmet`, CORS restreint à `FRONTEND_URL` avec `credentials: true`, rate limit sur `/api/auth/*` (10 req/min/IP pour login/forgot), validation zod sur tous les bodies/queries, upload images uniquement (jpeg/png/webp, 5 Mo max), noms de fichiers générés (uuid).
- Aucune donnée sensible dans les logs (mots de passe, tokens).

## 8. Environnement & démarrage
```bash
docker compose up -d                          # postgres
cd backend && npm i && npx prisma migrate dev && npx prisma db seed && npm run dev
cd ai-service && python -m venv .venv && .venv\Scripts\activate && pip install -r requirements.txt && uvicorn app.main:app --port 8000 --reload
cd frontend && npm i && npm run dev
```
Variables : voir `backend/.env.example`, `ai-service/.env.example`, `frontend/.env.example`.

Pour l'IA, créer un rôle PostgreSQL en lecture seule (`diouan_ai`, cf. `database/init/01-readonly-role.sql`, exécuté automatiquement par docker-compose au premier démarrage).
