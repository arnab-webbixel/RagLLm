Got it 👍 — here’s the updated **README.md** including a **Setup & Environment Variables** section at the top, so anyone can run your project from scratch without guessing.

---

# 📰 RAG LLM Chatbot

Backend service that ingests news articles, runs RAG pipeline with embeddings, and provides chat APIs with **authentication**, **Redis caching**, and **Postgres persistence**.

---

## ⚙️ Setup

### 1️⃣ Clone the repo

```bash
git clone https://github.com/yourusername/rag-llm.git
cd rag-llm
```

### 2️⃣ Install dependencies

```bash
npm install
```

### 3️⃣ Setup `.env`

Create a `.env` file in the root:

```env
# Server
PORT=7000
JWT_SECRET=supersecretkey

# Database
DATABASE_URL=postgresql://<USER>:<PASSWORD>@localhost:5432/mydb

# Redis
REDIS_URL=redis://localhost:6379

# Gemini API
GEMINI_API_KEY=your_google_gemini_api_key
```

### 4️⃣ Run database migrations

```bash
npx prisma migrate dev --name init
```

### 5️⃣ Start the server

```bash
npm run dev
```

✅ You should see:

```
🚀 Server running on:
   → Local:   http://localhost:7000
   → Network: http://192.168.xxx.xxx:7000
```

---

## 🔑 API Endpoints & Example Requests

All requests use JSON and require `Content-Type: application/json`.
Authentication-protected routes require a JWT token in the header:

```
-H "Authorization: Bearer <JWT_TOKEN>"
```

---

### 1️⃣ User Authentication

#### 🔹 Register User

```bash
curl -X POST http://localhost:7000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"secret","name":"Test User"}'
```

#### 🔹 Login User

```bash
curl -X POST http://localhost:7000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"secret"}'
```

---

### 2️⃣ Chat API

#### 🔹 Send a Chat Message

```bash
curl -X POST http://localhost:7000/api/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer JWT_TOKEN_HERE" \
  -d '{"sessionId":"session123","message":"Who won the cricket world cup?"}'
```

---

### 3️⃣ Session Management

#### 🔹 Get Chat History

```bash
curl -X GET http://localhost:7000/api/session/session123/history \
  -H "Authorization: Bearer JWT_TOKEN_HERE"
```

#### 🔹 Reset Session

```bash
curl -X POST http://localhost:7000/api/session/session123/reset \
  -H "Authorization: Bearer JWT_TOKEN_HERE"
```

---

## 🗄️ Storage Design

* **Redis** → fast in-memory chat history (per session, short-term)
* **Postgres (Prisma ORM)** → permanent transcripts tied to users
* **Gemini API** → used for final LLM answers
* **Vector DB (Pinecone/Chroma)** → semantic search context for RAG

---

Do you want me to also add a **Frontend React usage section** (with example API calls using `fetch/axios`) so your README is full-stack ready?
