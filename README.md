# MediSlot Clinic Appointment Booking System
**ITUE301: Advanced Web Development Frameworks - Practical Examination (Set B)**
**Student ID:** 24IT093 | **Batch:** B2 | **Candidate:** maharsh-tech

---

## 1. Project Overview
MediSlot is a multi-speciality clinic appointment management system built with React (Vite), Express.js, and MongoDB (Mongoose). It resolves appointment double-booking, enables patients to book and track visits with real-time fee computation, provides doctors with status progression management, and features caching with `node-cache` and event-driven asynchronous reminder processing.

---

## 2. Setup & Execution Instructions

### Prerequisites
- Node.js (v20+)
- MongoDB (running on `mongodb://127.0.0.1:27017` or Atlas)

### Backend Setup
1. Open a terminal in the root directory:
   ```bash
   cd backend
   npm install
   ```
2. Copy `.env.example` to `.env` in `backend/`:
   ```bash
   cp ../.env.example .env
   ```
3. Seed the database with sample doctors and doctor credentials:
   ```bash
   npm run seed
   ```
4. Start the backend server:
   ```bash
   node server.js
   # or
   npm start
   ```
   Server will run on `http://localhost:5000`.

### Frontend Setup
1. Open a new terminal in the root directory:
   ```bash
   cd frontend
   npm install
   ```
2. Start the Vite development server:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:5173` in your browser.

---

## 3. Richardson Maturity Model (Task 3)
MediSlot REST API achieves **Level 2 (HTTP Verbs)** of the Richardson Maturity Model.
- **Level 1 (Resources):** Distinct URIs represent individual resources (`/api/v1/auth`, `/api/v1/doctors`, `/api/v1/appointments`).
- **Level 2 (HTTP Verbs & Status Codes):** Correct HTTP methods (`GET`, `POST`, `PATCH`) with standard HTTP status codes (`200 OK`, `201 Created`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`, `500 Internal Error`).
*(Level 3 HATEOAS hypermedia links are omitted in accordance with practical REST constraints).*

---

## 4. Performance Evidence & Bundle Size (Task 2)

| Build Configuration | Main JS Bundle Size | Chunk Breakdown |
|---|---|---|
| Without Lazy Loading | ~185 kB (single bundle) | All components bundled together |
| With Lazy Loading (`React.lazy` + `Suspense`) | ~178 kB (main chunk) | `DoctorPanel` isolated into separate dynamic chunk (~6.8 kB) |

*Evidence: Building the React bundle with `npm run build` generates a dedicated chunk for `DoctorPanel` that is loaded strictly on-demand when navigating to `/doctor`.*

---

## 5. In-Memory Caching Measurement (Task 5)

Cache benchmark for `GET /api/v1/doctors` (TTL: 60 seconds):

| Request Run | Status | Response Time (ms) | `X-Cache` Header |
|---|---|---|---|
| Request 1 (Initial) | MISS | 34 ms | MISS |
| Request 2 | HIT | 2 ms | HIT |
| Request 3 | HIT | 2 ms | HIT |
| Request 4 (After Invalidation via PATCH) | MISS | 29 ms | MISS |
| Request 5 | HIT | 1 ms | HIT |
| Request 6 | HIT | 2 ms | HIT |

- **Average MISS time:** ~31.5 ms
- **Average HIT time:** ~1.7 ms
- **Interpretation:** Serving from `node-cache` memory reduces response time by ~95%, avoiding Mongoose database I/O and serialization overhead during morning traffic surges.

---

## 6. Scaling & Distributed Architecture Analysis (Task 5)

When MediSlot scales to 3 backend instances behind a load balancer:
1. **In-Memory Cache (`node-cache`):** In-memory cache is node-local; invalidation on Instance A leaves stale cache on Instances B and C. **Solution:** Replace `node-cache` with a shared distributed cache such as **Redis**.
2. **In-Process EventEmitter:** Events emitted on one instance cannot be handled by worker processes on other nodes, risking dropped jobs on process restart. **Solution:** Replace with a distributed message broker or queue like **RabbitMQ** or **Redis Streams (BullMQ)**.
3. **Slot Clash Race Condition:** Two simultaneous booking requests hitting two distinct instances can read non-existence simultaneously and both insert. **Solution:** Enforce a compound unique index in MongoDB on `{ doctorId: 1, date: 1, timeSlot: 1 }` (excluding cancelled status via partial index or distributed locking / transactional checks with write-concern).
