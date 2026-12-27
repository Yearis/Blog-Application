# NeXus

NeXus is a full-stack blogging and discussion app I built to write posts, talk in nested comment threads, follow people, get real-time notifications, and handle moderation with proper roles and appeals.

## Architecture

```mermaid
flowchart LR
    User["Browser"] --> Next["Next.js Frontend\n(React 19, Tailwind, TanStack Query)"]
    Next -->|"REST API (HttpOnly cookies + CSRF)"| Spring["Spring Boot Backend\n(Java 21, Spring Security)"]
    Next <-->|"SSE /api/notifications/stream"| Spring
    Spring --> MySQL[("MySQL 8.0")]
    Spring --> Qdrant[("Qdrant Vector DB")]
    Spring --> SMTP["Brevo SMTP\n(OTP emails)"]
    Spring --> HF["Hugging Face\n(Embeddings)"]
```

## What's Inside

- **Frontend (`frontend/`):** Next.js 16 (App Router), React 19, Tailwind CSS v4, Base UI / shadcn, TanStack Query, Lucide icons, Inter font, light/dark mode.

- **Backend (`backend/`):** Spring Boot 4 (Java 21), Spring Security (JWT in HttpOnly cookies + CSRF protection), Spring Data JPA, MySQL 8.0, Qdrant for vector-based recommendations, MapStruct, Swagger/OpenAPI, Brevo SMTP for email OTPs.

## Running Locally

### 1. Start the Backend (Docker)

```bash
cd backend
cp .env.example .env
# Fill in your MySQL, JWT_SECRET, Brevo SMTP, and Hugging Face values in .env
docker compose up -d --build
```

That brings up:

- **Spring Boot API:** `http://localhost:8080/blog-application`
- **MySQL 8.0:** `localhost:3307`
- **Qdrant:** `http://localhost:6333`

### 2. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

Make sure `frontend/.env.local` points to the backend:

```env
NEXT_PUBLIC_API_URL="http://localhost:8080/blog-application"
```

Open `http://localhost:3000`.

## More Details

- [Frontend README](./frontend/README.md)
- [Backend README](./backend/README.md)
