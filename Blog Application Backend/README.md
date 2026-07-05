# 🖋️ Blog Application Backend

A robust, containerized RESTful API for a community blogging platform. Built with **Spring Boot**, secured with **JWT**, integrated with **Qdrant Vector Database** for semantic search and AI recommendations, documented using **Swagger** and fully dockerized.

The application features advanced data handling like **Reddit**, ensuring discussions remain even when users or posts are deleted.

**[Live Demo on Render](https://blog-application-backend-nllp.onrender.com/blog-application/index.html)**

## ✨ Key Features

### 🔄 Logic & Data Handling
* **Persistent Threading (Reddit-Style):** To keep conversations readable even after a user leaves, I implemented "Graceful Deletion." Instead of a hard DELETE, the database updates the content to [removed] while keeping the comment tree intact.
* **Smart Engagement:** I simplified the feature by automatically liking a post upon creation because if you wrote it, you probably like it. I also implemented a Like Toggle to ensure users can only like a ppost/comment only once.
* **Toggle Likes:** Users can toggle likes on posts and comments (ensuring one like per user).
* **Saved Posts & Comments:** I added a private bookmarking system so users can save posts and comments for later. Saving items is private, does not trigger notifications, and has no effect on recommendations. (This also implemenets the toggle feature)

### 🧠 Semantic & AI-Powered Discovery
* **Global & Personal Feeds:** I implemented a chronological Global feed for platform-wide discovery, and a chronological Personal feed based on posts from creators the logged-in user follows (excluding muted creators).
* **AI Recommendation Feed:** I built a hybrid recommendation engine. When a user has a fresh account (with 0 likes and 0 follows), it falls back directly to the **Global Feed**. But as soon as they have at least one liked post or follow one creator, it computes their custom profile vector and fetches the top 150 candidates from a **Qdrant Vector DB**, re-ranking them dynamically in MySQL (combining likes, follower counts, and recency) for a personalized feed.
* **Resilient Failover:** To prevent downtime, the recommendation system has a **1.5-second timeout failover**. If Qdrant, the database, or the Hugging Face embedding API goes offline or takes too long, it quietly falls back to the user's **Personal Feed** (which retrieves posts from creators the user follows, ranked by their popularity and recency).
* **Fuzzy Search:** Users can find posts using partial keywords (e.g., searching "Java" finds "Spring Boot a powerful Java Framework").
* **Custom Comment Sorting:** I added sorting filters to comments. Users can sort comments by default (a hybrid balance of likes and age), bylikes (most liked first), or chronologically (newest first). Replies are kept strictly chronological (first reply at the top) to keep discussion threads readable.
* **Pagination:** API endpoints support `pageNo` and `pageSize` parameters. All list fetches are paginated by default to prevent payload bloat.

### 🛡️ Security & Access
* **JWT Authentication:** Stateless security protecting write operations (Create/Update/Delete).
* **Public Read Access:** Unauthenticated users can register/authenticate, browse posts, and view user profiles.

## 🛠 Tech Stack

![Java](https://img.shields.io/badge/java-%23ED8B00.svg?style=for-the-badge&logo=openjdk&logoColor=white)
![Spring](https://img.shields.io/badge/spring-%236DB33F.svg?style=for-the-badge&logo=spring&logoColor=white)
![MySQL](https://img.shields.io/badge/mysql-%2300f.svg?style=for-the-badge&logo=mysql&logoColor=white)
![Qdrant](https://img.shields.io/badge/Qdrant-%23e63946.svg?style=for-the-badge&logo=qdrant&logoColor=white)
![Docker](https://img.shields.io/badge/docker-%230db7ed.svg?style=for-the-badge&logo=docker&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-black?style=for-the-badge&logo=JSON%20web%20tokens)

---

## 🚀 Quick Start

Run the entire application (App + MySQL Database + Qdrant Vector DB) instantly.

**1. Clone the repository**
```bash
git clone https://github.com/Yearis/Blog-Application-Backend.git
cd Blog-Application-Backend
```

**2. Configure Environment**
Create a `.env` file in the root directory (refer to `.env.example`) and add your database, Qdrant, and JWT secrets.

**3. Build & Run**
```bash
docker-compose up --build
```
The application will start on port 8080.

### 📚 API Documentation
Once the application is running, you can explore and test all endpoints using the interactive Swagger UI:

[View API Docs](https://blog-application-backend-nllp.onrender.com/blog-application/swagger-ui/index.html)

Created by 👨‍💻 [Yearis](https://github.com/Yearis)
