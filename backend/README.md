# NeXus — Backend

This is the REST API and real-time notification service for NeXus, built with Spring Boot and Java 21.

## Stack

- **Spring Boot 4.0.0** & **Java 21**
- **Spring Security** — JWT stored in HttpOnly cookies, CSRF cookie filter, role-based access (`ROLE_USER`, `ROLE_ADMIN`, `ROLE_SUPER_ADMIN`), and read-only enforcement for banned users
- **Spring Data JPA** + **MySQL 8.0**
- **Qdrant** vector database for post recommendations
- **MapStruct** & **Lombok**
- **springdoc-openapi (Swagger UI)** for API docs

## Architecture

```mermaid
flowchart TD
    Client["Frontend / Client"] --> Security["SecurityConfig + JwtAuthenticationFilter + CSRF"]
    Security --> Controllers["REST Controllers\n(Auth, User, Follow, Post, Comment, Feed, Notification, Report, Appeal, Admin)"]
    Controllers --> Services["Service Layer"]
    Services --> Repos["JPA Repositories"]
    Repos --> MySQL[("MySQL 8.0")]
    Services --> Qdrant[("Qdrant Vector DB")]
    Services --> SSE["SseService\n(Real-time notifications)"]
    Services --> Mail["Email OTP (Brevo SMTP)"]
```

## Main Features

- Auth with email verification OTPs, forgot password flow, login, and logout
- Posts and nested comments with Reddit-style upvote/downvote (`+1`, `-1`, `0`), saving, editing, and soft deletes
- Follow/mute graph, search, global/personal/recommendation/history feeds
- Real-time notifications over Server-Sent Events (`/api/notifications/stream`)
- Reports, user appeals, moderation logs, role updates, ban/unban, and one-click restore endpoints under `/api/admin/**`

## Environment Variables

Copy `.env.example` to `.env` in `backend/` and fill in your values:

```env
MYSQL_DB=mydatabase
MYSQL_USER=root
MYSQL_PASS=
MYSQL_ROOT_PASS=

DB_URL=jdbc:mysql://localhost:3307/mydatabase?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true
DB_USERNAME=root
DB_PASSWORD=
JWT_SECRET=

HF_ACCESS_TOKEN=
BREVO_SMTP_HOST=
BREVO_SMTP_PORT=
MAIL_SENDER=
BREVO_SMTP_USERNAME=
BREVO_SMTP_PASSWORD=
```

## Running Locally

### With Docker Compose (recommended)

```bash
cd backend
docker compose up -d --build
```

The API runs at `http://localhost:8080/blog-application`.

### With Maven Wrapper

If MySQL and Qdrant are already running:

```bash
cd backend
./mvnw spring-boot:run
```

On Windows:

```powershell
.\mvnw.cmd spring-boot:run
```
