# Café Diouan – Contrat Service IA (FastAPI)

> Service Python 3.13 / FastAPI sur le port `8000`.
> **Appelé uniquement par l'API Node** (jamais par le navigateur).
> Prose en français, identifiants et payloads en anglais.

---

## 1. Sécurité & conventions

- **Authentification inter-services** : toute route (hors `/health`) exige le header `X-Internal-Key: <AI_INTERNAL_KEY>`. Sans clé valide → `401 Unauthorized`.
- **Aucune donnée inventée** : si l'historique en base est inférieur au seuil minimum requis, le service répond `200 OK` avec `status: "insufficient_data"`, les compteurs observés vs requis, et des listes vides. Il ne fabrique jamais de prévisions ni de recommandations fictives.
- **Aucun prix exposé** dans `/recommendations/{userId}` (le service travaille sur les quantités et co-occurrences ; les prix ne sont pas nécessaires).

---

## 2. Accès aux données PostgreSQL

Le service lit **directement** PostgreSQL en **lecture seule** via `DATABASE_URL` (avec le rôle `diouan_ai` qui n'a que `SELECT` sur `public`, cf. `database/init/01-readonly-role.sql`).
- Driver : `SQLAlchemy 2` + `psycopg[binary] 3`, session en `AUTOCOMMIT` / `READ ONLY`.
- Tables lues : `orders`, `order_items`, `products`, `categories`, `matches`, `users`, `roles`, `cafe_settings`.
- Commandes prises en compte pour l'apprentissage : `status IN ('ACCEPTED', 'PREPARING', 'READY', 'COMPLETED')` pour l'impact/demande réalisée (par défaut `COMPLETED` pour la prévision stricte, ou `ACCEPTED..COMPLETED` selon le modèle, documenté ci-dessous ; jamais `REFUSED` ni `CANCELLED`).
- Fuseau horaire pour l'agrégation par jour/heure : `Africa/Casablanca` (`AT TIME ZONE 'Africa/Casablanca'`).
- Le service ne écrit **jamais** dans la table `predictions` : c'est l'API Node qui met en cache les réponses `status: "ok"` si besoin.

---

## 3. Seuils minimum d'historique (`thresholds.py`)

| Fonctionnalité | Seuil minimum requis | Source analysée |
|---|---|---|
| Prévision de demande (`forecast/*`) | ≥ **14 jours distincts** avec au moins 1 commande valide ET ≥ **30 commandes** (`COMPLETED`) | `orders` |
| Segmentation / insights clients (`insights/customers`) | ≥ **10 clients** ayant chacun ≥ **1 commande** (`COMPLETED`) | `users` + `orders` |
| Associations de produits (`insights/associations`) | ≥ **30 commandes** contenant **≥ 2 produits distincts** | `order_items` |
| Impact des matchs (`insights/match-impact`) | ≥ **5 jours avec match** (`match_id IS NOT NULL` ou match programmé ce jour) ET ≥ **10 jours sans match** ayant des commandes | `orders` + `matches` |
| Recommandations perso (`recommendations/{userId}`) | Pour le mode collaboratif/panier : ≥ **20 commandes** multi-produits globales ; si le client a ≥ 1 commande, sinon fallback popularité si ≥ **10 commandes** globales | `orders` + `order_items` |

### Format standard `insufficient_data`

```json
{
  "status": "insufficient_data",
  "message": "Historique insuffisant pour générer une prévision fiable.",
  "requirements": {
    "minDistinctDays": 14,
    "currentDistinctDays": 4,
    "minOrders": 30,
    "currentOrders": 11
  }
}
```
Chaque endpoint adapte les clés de `requirements` à ses seuils, en conservant toujours `status: "insufficient_data"`, `message` (en français), `requirements`.

---

## 4. Endpoints

### `GET /health` (sans clé)
- **200 OK** : `{ "status": "ok", "database": "connected" }` (ou `503` si DB injoignable).

---

### `POST /forecast/train`
Entraîne (ou ré-entraîne) en mémoire / disque local (`MODEL_DIR`) le modèle de prévision journalière à partir de l'historique PostgreSQL (ex. régression / GradientBoosting sur features calendaires : jour de semaine, week-end, présence de match, moyenne mobile 7j).
- **Body** (optionnel) : `{ "horizonDays": 7 }`
- **200 OK (`ok`)** :
  ```json
  {
    "status": "ok",
    "modelVersion": "demand-v1-20261207T153000Z",
    "trainedOn": { "ordersCount": 142, "distinctDays": 28, "from": "2026-11-09", "to": "2026-12-06" },
    "metrics": { "mae": 2.4, "rmse": 3.1 }
  }
  ```
- **200 OK (`insufficient_data`)** : format standard §3.

---

### `GET /forecast/demand`
Prévision du volume de commandes (et top produits prévus) sur les `days` prochains jours.
- **Query** : `?days=7&productId=<uuid optionnel>` (`days` ∈ `1..30`, défaut `7`).
- **200 OK (`ok`)** :
  ```json
  {
    "status": "ok",
    "modelVersion": "demand-v1-20261207T153000Z",
    "days": 7,
    "productId": null,
    "forecast": [
      {
        "date": "2026-12-08",
        "predictedOrders": 18.5,
        "lowerBound": 14.0,
        "upperBound": 23.0,
        "hasFeaturedMatch": true
      }
    ],
    "topProductsExpected": [
      { "productId": "uuid", "productName": "Thé marocain", "predictedQuantity": 24.0 }
    ]
  }
  ```
- **200 OK (`insufficient_data`)** : format standard §3.

---

### `GET /insights/customers`
Analyse RFM / segmentation des clients actifs (`Recency`, `Frequency`, `Monetary` optionnel si prix non renseignés → dans ce cas RF uniquement, sans inventer de montants).
- **200 OK (`ok`)** :
  ```json
  {
    "status": "ok",
    "totalAnalyzedCustomers": 38,
    "segments": [
      { "segment": "CHAMPIONS", "label": "Fidèles réguliers", "count": 9, "share": 0.237 },
      { "segment": "LOYAL", "label": "Habitués", "count": 14, "share": 0.368 },
      { "segment": "AT_RISK", "label": "À relancer", "count": 8, "share": 0.211 },
      { "segment": "NEW", "label": "Nouveaux", "count": 7, "share": 0.184 }
    ],
    "peakArrivalHours": [
      { "hour": 18, "share": 0.22 },
      { "hour": 19, "share": 0.26 }
    ]
  }
  ```
- **200 OK (`insufficient_data`)** : format standard §3.

---

### `GET /insights/associations`
Règles d'association produits (co-occurrences dans une même commande : support, confiance, lift).
- **Query** : `?minSupport=0.05&limit=20`
- **200 OK (`ok`)** :
  ```json
  {
    "status": "ok",
    "analyzedMultiItemOrders": 64,
    "rules": [
      {
        "antecedent": { "productId": "uuid", "name": "Café noir" },
        "consequent": { "productId": "uuid", "name": "Eau minérale" },
        "support": 0.22,
        "confidence": 0.58,
        "lift": 1.65
      }
    ]
  }
  ```
- **200 OK (`insufficient_data`)** : format standard §3.

---

### `GET /insights/match-impact`
Compare l'activité des jours/créneaux avec match diffusé (`matches` non masqués / `orders.match_id`) vs jours sans match.
- **200 OK (`ok`)** :
  ```json
  {
    "status": "ok",
    "sample": { "matchDays": 8, "nonMatchDays": 20 },
    "avgOrdersMatchDay": 24.5,
    "avgOrdersNonMatchDay": 15.2,
    "upliftPercent": 61.2,
    "topProductsOnMatchDays": [
      { "productId": "uuid", "name": "Thé marocain", "avgPerMatchDay": 9.4 }
    ]
  }
  ```
- **200 OK (`insufficient_data`)** : format standard §3.

---

### `GET /recommendations/{userId}`
Recommandations de produits pour un client donné, basées sur son historique personnel + co-occurrences globales (ou top popularité si nouveau client et historique global suffisant). **Aucun prix.**
- **Query** : `?limit=5`
- **200 OK (`ok`)** :
  ```json
  {
    "status": "ok",
    "strategy": "cooccurrence",
    "items": [
      {
        "productId": "uuid",
        "name": "Café crème",
        "categoryName": "Boissons chaudes",
        "score": 0.87,
        "reason": "Souvent commandé avec vos produits habituels"
      }
    ]
  }
  ```
- **200 OK (`insufficient_data`)** : format standard §3.
