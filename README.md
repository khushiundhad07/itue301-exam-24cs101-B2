# SwiftParcel - Courier Booking & Tracking System

ITUE301 Open-Book Practical Exam - Roll 24CS101, Batch B2, SET A

Customers book and track parcels, delivery agents update parcel status, and the hub list is cached for speed.
Stack: React (Vite) + Express.js + MongoDB (Mongoose) + JWT + bcrypt + node-cache + Node.js EventEmitter.

```
/backend    Express REST API (CommonJS)
/frontend   React app (Vite)
```

---

## 1. MongoDB setup

1. Create a free cluster on MongoDB Atlas (or install MongoDB locally).
2. Create a database user and allow your IP address (Network Access).
3. Copy the connection string, e.g. `mongodb+srv://<user>:<password>@<cluster>/swiftparcel`.
   Collections `customers`, `hubs` and `parcels` are created automatically by Mongoose.

## 2. Backend - run instructions

```bash
cd backend
npm install
cp .env.example .env     # then fill in MONGO_URI, JWT_SECRET, PORT
npm run seed             # inserts 3 hubs (1 not operational) + 1 agent account
npm start                # same as: node server.js   -> http://localhost:5000
```

`.env` keys: `MONGO_URI`, `JWT_SECRET`, `PORT` (see `backend/.env.example`). The real `.env` is not committed.

Seeded agent account (role set directly in the DB): `agent@swiftparcel.com` / `Agent@123`.
Customers sign up with `POST /api/v1/auth/register` (role is always `customer`).

## 3. Frontend - run instructions

```bash
cd frontend
npm install
cp .env.example .env     # VITE_API_URL=http://localhost:5000
npm run dev              # http://localhost:5173
npm run build            # production build (bundle-size evidence)
```

Routes: `/` Login, `/book` Book Parcel (protected), `/my-parcels` My Parcels (protected),
`/agent` Agent Panel (lazy-loaded, role agent only).

---

## 4. REST API (base `/api/v1`)

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | /auth/register | Public | Register customer (bcrypt, role always customer) |
| POST | /auth/login | Public | Verify password, return JWT {id, role}, expiry 1h |
| GET | /hubs | Public | List hubs (cached, X-Cache header) |
| PATCH | /hubs/:id | Agent | Toggle isOperational (invalidates cache) |
| POST | /parcels | Customer | Book a parcel (charge computed on server) |
| GET | /parcels/my | Customer | Logged-in customer's parcels, newest first |
| PATCH | /parcels/:id/cancel | Owner only | Cancel own parcel (only when booked) |
| PATCH | /parcels/:id/status | Agent | Move parcel to the next status |

Middleware order: `requestLogger` -> `express.json()` -> routers -> 404 handler -> error handler.

### Richardson Maturity Model: Level 2

The API exposes separate resources (`/hubs`, `/parcels/:id`) and uses proper HTTP verbs (GET, POST, PATCH)
with meaningful status codes (200, 201, 400, 401, 403, 404, 409, 500). It does not return hypermedia links (HATEOAS), so it is not Level 3.

---

## 5. Lazy loading - bundle size (Task 2)

| Build | Main JS bundle | Size | gzip |
|---|---|---|---|
| Before lazy loading (AgentPanel normal import) | index-DJ0qkghM.js | 264.96 kB | 84.13 kB |
| After lazy loading (React.lazy + Suspense) | index-CY2LLfHS.js | 266.67 kB | 84.79 kB |

After lazy loading, Vite emits a separate chunk `AgentPanel-m8WhDlqg.js` (0.25 kB) that is downloaded only when `/agent` is opened.
The main bundle grew slightly (~1.7 kB) because AgentPanel is only a heading and placeholder, while Vite adds a small
dynamic-import/preload helper to the main bundle. The real saving appears when the lazy page contains heavy code
(tables, forms, libraries) that most users (customers) never need to download.

---

## 6. Caching - response times (Task 5b)

`GET /api/v1/hubs` measured with curl (`time_total`). Before each MISS the cache was cleared by calling `PATCH /hubs/:id` as agent;
the HIT requests were repeated within the 60 s TTL.

| Request | X-Cache | Response time (ms) |
|---|---|---|
| 1 | MISS | 66.9 |
| 2 | MISS | 34.1 |
| 3 | MISS | 63.4 |
| **Average MISS** | | **54.8** |
| 1 | HIT | 2.5 |
| 2 | HIT | 2.6 |
| 3 | HIT | 1.9 |
| **Average HIT** | | **2.3** |

Interpretation: serving hubs from node-cache (HIT, ~2.3 ms) is about 24x faster than querying MongoDB Atlas (MISS, ~54.8 ms), because a HIT skips the network round-trip to the database entirely.

---

## 7. Scaling analysis (Task 5d)

With 3 backend instances behind a load balancer, each instance has its own node-cache, so caches go out of sync: a `PATCH /hubs/:id` clears the cache only on the instance that received it, and the others keep serving stale hubs for up to 60 s.
The in-process EventEmitter only reaches listeners in the same process, so if that instance crashes or restarts, pending notifications are lost, and the work cannot be shared or retried across instances.
Fix: replace node-cache with a shared Redis cache, and replace the EventEmitter with a message queue (RabbitMQ, BullMQ on Redis, or Kafka) consumed by separate worker processes.
This keeps every API instance stateless (no data held in process memory; JWT already keeps auth stateless), so any instance can serve any request and instances can be added or removed freely.
