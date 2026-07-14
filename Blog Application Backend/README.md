# 🖋️ Blog Application Backend

A robust, containerized RESTful API for a community blogging platform. Built with **Spring Boot 3**, secured with stateless **JWT**, integrated with **Qdrant Vector Database** for semantic search and AI-driven recommendations, real-time notifications via **Server-Sent Events (SSE)**, dynamic content reporting, and full dockerization.

**[Live Demo on Render](https://blog-application-backend-nllp.onrender.com/blog-application/index.html)**

---

## ✨ Key Features

### 🔄 Data & Discussion Management
* **Persistent Threading (Reddit-Style):** To preserve discussions, the application implements "graceful deletion." When a user soft-deletes a post or comment, the record is flagged, and the text updates to `[deleted by user]`/`[removed by admin]`, keeping the reply tree intact.
* **Toggled Likes:** Users can toggle likes on posts and comments (ensuring one like per user). Includes automated author notification milestones (every 5 likes).
* **Saved Posts & Comments:** A private bookmarking system allows users to save posts or comments. Bookmarked items do not influence recommendations and are completely private.

### 🧠 Semantic & AI-Powered Discovery
* **Global & Personal Feeds:** Features a chronological Global feed for platform-wide discovery, and a chronological Personal feed aggregating posts from followed creators (excluding muted accounts).
* **AI Recommendation Feed:** A hybrid recommendation engine. Fresh accounts (with 0 likes and 0 follows) fallback to the Global Feed. Active users receive personalized recommendations derived by computing a user profile vector from their likes, follows, and view history, matching them against candidate vectors from a **Qdrant Vector DB**, and re-ranking using MySQL metrics (likes, followers, recency).
* **Resilient Failover:** Built-in **1.5-second timeout failover** for recommendations. If Qdrant or Hugging Face embedding services are offline or slow, it quietly falls back to the user's Personal Feed.
* **Fuzzy & Semantic Search:** Users can find posts using partial keywords or semantic vectors.

### 🔔 Real-Time Notifications & Streaming
* **SSE Emitters:** Provides real-time event streaming via Server-Sent Events (`GET /api/notifications/stream`). Clients receive immediate notifications (likes, replies, follows, deletion alerts) without HTTP polling.
* **Notification Type Filtering:** Allows users or administrators to fetch and filter notifications by specific types (e.g. `/api/notifications?type=REPORT` or `/api/notifications?type=COMMENT`).

### 🚨 Content Reporting System
* **Report Endpoints:** Allows users to report other Users, Posts, or Comments under `ReportCriteria` enum options (`SPAM`, `HARASSMENT`, `HATE_SPEECH`, `EXPLICIT_CONTENT`, `VIOLENCE`, `OTHER`).
* **Admin Notifications:** Filing a report automatically dispatches a system-wide persistent and real-time (SSE) notification to all users holding the `ROLE_ADMIN` role.

### 🛡️ Security & Session Controls
* **Stateless JWT Security:** Implements JWT-based access controls for write actions (Create/Update/Delete). Public read access is enabled for profiles, posts, and comments.
* **Method-Level Security:** Centralized URL path rules in `SecurityFilterChain` combined with method-level `@PreAuthorize("hasRole('ROLE_ADMIN')")` restrictions for admin functions.
* **Session Invalidation:** Leverages `passwordVersion` tracking. Changing password, updating email, or banning a user increments their session version in the database, instantly invalidating active JWTs.

---

## 🛠 Tech Stack

- **Framework:** Spring Boot 3, Spring Security, Spring Data JPA
- **Database:** MySQL
- **Vector DB:** Qdrant (semantic vector storage & similarity search)
- **Embedding Model:** Hugging Face Inference API (`all-MiniLM-L6-v2`)
- **Real-Time:** Server-Sent Events (SSE)
- **Documentation:** Swagger / OpenAPI 3
- **Containerization:** Docker & Docker Compose

---

## 🚀 Quick Start

Run the entire application (App + MySQL Database + Qdrant Vector DB) instantly.

**1. Clone the repository**
```bash
git clone https://github.com/Yearis/Blog-Application-Backend.git
cd Blog-Application-Backend
```

**2. Configure Environment**
Create a `.env` file in the root directory (refer to `.env.example`) and add your database, Qdrant, and Hugging Face secrets.

**3. Build & Run**
```bash
docker-compose up --build
```
The application will start on port 8080.

### 📚 API Documentation
Explore and test all endpoints using the interactive Swagger UI:
[View API Docs](https://blog-application-backend-nllp.onrender.com/blog-application/swagger-ui/index.html)

Created by 👨‍💻 [Yearis](https://github.com/Yearis)
