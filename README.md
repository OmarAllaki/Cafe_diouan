# Café Diouan – Plateforme de pré-commande

Plateforme web de pré-commande (retrait sur place, sans livraison) pour le **Café Diouan** (Nahda 1, Rabat).

## Documentation & contrats

- [Architecture & règles métier](docs/ARCHITECTURE.md)
- [API REST & Socket.IO](docs/API.md)
- [API Service IA (FastAPI)](docs/AI_API.md)
- [Schéma PostgreSQL (Prisma)](backend/prisma/schema.prisma)
- [Spécification du Seed](docs/SEED.md)

## Prérequis

- Node.js 22+
- Python 3.13+
- Docker & Docker Compose (pour PostgreSQL 16)

## Démarrage rapide

1. **Base de données** :
   ```bash
   docker compose up -d
   ```

2. **Backend (`backend/`)** :
   ```bash
   cd backend
   cp .env.example .env
   npm install
   npx prisma migrate dev
   npx prisma db seed
   npm run dev
   ```

3. **Service IA (`ai-service/`)** :
   ```bash
   cd ai-service
   cp .env.example .env
   python -m venv .venv
   # Windows PowerShell : .venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```

4. **Frontend (`frontend/`)** :
   ```bash
   cd frontend
   cp .env.example .env
   npm install
   npm run dev
   ```
