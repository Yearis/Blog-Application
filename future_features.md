# 🚀 Future Features Roadmap & System Design

This document details the architectural design, database schemas, and API endpoints for the next set of features to be implemented in the **Blog Application Backend**.

---

## 📰 1. AI-Powered Live Feed System (Spring AI & Vector Database)
Rather than a simple chronological feed, we will implement an AI-powered semantic recommendation feed. It recommends posts to users based on the contextual meaning of what they have previously liked.

```mermaid
graph TD
    A[User Creates Post] --> B[Spring Boot Backend]
    B -->|Send Text Content| C[Hugging Face Inference API]
    C -->|Return 768-dimension Vector Embedding| B
    B -->|Save Vector Payload| D[(Qdrant Vector Database)]
    
    E[User Requests Recommendation Feed] --> F[Calculate Average Vector of Liked Posts]
    F -->|Query Most Similar Vectors| D
    D -->|Return Recommended Post IDs| E
```

### Technical Architecture
1. **Spring AI Integration:** Use the `spring-ai-huggingface-spring-boot-starter` library to connect Spring Boot to Hugging Face's open-source embedding models (like `all-MiniLM-L6-v2`) via HTTP Inference API.
2. **Vector Database (Qdrant):**
   * **Why Qdrant:** Qdrant is a highly optimized, open-source vector search engine written in Rust. It runs inside a lightweight Docker container, has native Spring AI support, and handles vector similarity searches (Cosine Similarity) in microseconds.
   * **Setup:** We will spin up Qdrant in our `compose.yaml` alongside MySQL.
3. **Flow:**
   * **On Publish:** When a post is created, the text is sent to Hugging Face to generate a vector embedding. This vector is stored in Qdrant along with the corresponding `postId`.
   * **On Recommendation Query:** We fetch the user's liked posts, query their vectors, calculate the average vector, and ask Qdrant to return the top 10 most similar post IDs.

### API Endpoints
* `GET /api/feed/recommendations` — Fetch the AI-curated personalized recommendation feed (paginated).
* `GET /api/feed/global` — Fallback chronological global feed (paginated).

---

## 🔑 2. Session & Token Invalidation on Password Change
Since JWTs are stateless, they remain valid until they naturally expire. If a user changes their password (e.g., security breach), active sessions must be invalidated immediately.

### Architectural Approaches

```mermaid
graph TD
    A[Password Changed] --> B{Choose Option}
    B -->|Option 1| C[Password Versioning]
    B -->|Option 2| D[Redis Blacklisting]
    B -->|Option 3| E[Access/Refresh Tokens]
    
    C --> C1[Increment password_version in DB]
    C1 --> C2[JWT version claim mismatch invalidates token]
    
    D --> D1[Add old JWT to Redis with remaining TTL]
    D1 --> D2[Security Filter blocks blacklisted JWTs]
    
    E --> E1[Revoke long-lived Refresh Token]
    E1 --> E2[Short-lived Access Token expires in minutes]
```

#### Option A: Database-backed Password Versioning (Recommended)
* **Design:** Add an integer column `password_version` to the `User` entity.
* **Token Payload:** Include `password_version` as a claim in the JWT.
* **Validation:** In the `JwtAuthenticationFilter`, extract the user and verify that the token's version matches the database version.
* **Invalidation:** Increment the version in the database when the password changes. All old tokens will instantly fail validation and trigger a logout.

#### Option B: Redis-based Token Blacklisting
* **Design:** Maintain a blacklist cache in Redis.
* **Invalidation:** On password change, store the user's current token in Redis with a TTL matching the token's remaining lifespan.
* **Validation:** The `JwtAuthenticationFilter` checks Redis on every request; if the token exists in the blacklist, the request is rejected.

#### Option C: Dual Token System (Access & Refresh Tokens)
* **Design:** Issue short-lived Access Tokens (e.g., 15 minutes) and long-lived Refresh Tokens stored in the database.
* **Invalidation:** On password change, delete all refresh tokens from the database. The user is logged out once their current short-lived access token expires.

---

## 🗑️ 3. Soft Delete Pattern
To support Reddit-style deletion where data remains "set in stone" (e.g., you can still click a follow notification to view a profile that displays "[deleted]"), we will use a **Soft Delete** pattern instead of physical row deletion.

### Technical Approach
1. **Database Schema:** Add a `deleted` (`BIT(1) DEFAULT 0`) column to the `users`, `posts`, and `comments` tables.
2. **JPA Integration:**
   * Annotate entities with Hibernate's `@SQLDelete` to intercept SQL `DELETE` calls and rewrite them to updates:
     ```java
     @SQLDelete(sql = "UPDATE users SET deleted = true WHERE id = ?")
     ```
   * Use Hibernate's `@Where` filter to automatically filter out deleted records from normal fetches:
     ```java
     @Where(clause = "deleted = false")
     ```
3. **Preserving Relationships:** Because the database row is never physically deleted, foreign key constraints (like `sender_id` and `recipient_id` in `notifications`) are never violated. 
4. **Behavior:** If a user clicks a notification referencing a soft-deleted user, the API retrieves the user (bypassing the `@Where` filter if necessary using custom queries) and returns a profile showing `deleted = true`. The frontend can then render the page displaying `[deleted]` status.
