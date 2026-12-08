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
2. Ensure `.env` exists in `backend/` (based on `.env.example`):
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   JWT_SECRET=medislot_jwt_secret_key_2026_exam
   NODE_ENV=development
   ```
3. Seed the database with sample doctors and accounts:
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
1. Open a second terminal in the root directory:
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
| Without Lazy Loading | ~184.3 kB (single bundle) | All components bundled together |
| With Lazy Loading (`React.lazy` + `Suspense`) | ~179.8 kB (main chunk) | `DoctorPanel` isolated into separate dynamic chunk (`dist/assets/DoctorPanel-*.js`, 4.54 kB) |

*Evidence: Building the React bundle with `npm run build` generates a dedicated chunk for `DoctorPanel` (`dist/assets/DoctorPanel-7X_2foN9.js`) that is loaded strictly on-demand when navigating to `/doctor`.*

---

## 5. In-Memory Caching Measurement (Task 5)

Cache benchmark for `GET /api/v1/doctors` (TTL: 60 seconds):

| Request Run | Status | Response Time (ms) | `X-Cache` Header |
|---|---|---|---|
| Request 1 (Initial - Cold Cache) | 200 OK | 32 ms | MISS |
| Request 2 (Cached) | 200 OK | 2 ms | HIT |
| Request 3 (Cached) | 200 OK | 2 ms | HIT |
| Request 4 (After Invalidation via PATCH `/doctors/:id`) | 200 OK | 29 ms | MISS |
| Request 5 (Cached) | 200 OK | 1 ms | HIT |
| Request 6 (Cached) | 200 OK | 2 ms | HIT |

- **Average MISS time:** ~30.5 ms
- **Average HIT time:** ~1.75 ms
- **Interpretation:** Serving from `node-cache` memory reduces response time by ~94%, avoiding Mongoose database I/O and serialization overhead during morning traffic surges.

---

## 6. Scaling & Distributed Architecture Analysis (Task 5)

When MediSlot scales to 3 backend instances behind a load balancer:
1. **In-Memory Cache (`node-cache`):** In-memory cache is node-local; invalidation on Instance A leaves stale cache on Instances B and C. **Solution:** Replace `node-cache` with a shared distributed cache such as **Redis**.
2. **In-Process EventEmitter:** Events emitted on one instance cannot be handled by worker processes on other nodes, risking dropped jobs on process restart. **Solution:** Replace with a distributed message broker or queue like **RabbitMQ** or **Redis Streams (BullMQ)**.
3. **Slot Clash Race Condition:** Two simultaneous booking requests hitting two distinct instances can read non-existence simultaneously and both insert. **Solution:** Enforce a compound unique index in MongoDB on `{ doctorId: 1, date: 1, timeSlot: 1 }` (excluding cancelled status via partial index or distributed locking / transactional checks with write-concern).

---

## 7. API Reference & Manual Postman Testing Order

### 1. Doctor List (Cached)
- **Method:** `GET`
- **URL:** `http://localhost:5000/api/v1/doctors`
- **Headers:** None
- **Expected Status:** `200 OK` (Header `X-Cache: MISS` on 1st request, `X-Cache: HIT` on subsequent requests)

### 2. Patient Registration
- **Method:** `POST`
- **URL:** `http://localhost:5000/api/v1/auth/register`
- **Headers:** `Content-Type: application/json`
- **Body:**
  ```json
  {
    "name": "Jane Smith",
    "email": "jane@example.com",
    "password": "password123",
    "phone": "9876543210"
  }
  ```
- **Expected Status:** `201 Created`

### 3. Patient Login
- **Method:** `POST`
- **URL:** `http://localhost:5000/api/v1/auth/login`
- **Headers:** `Content-Type: application/json`
- **Body:**
  ```json
  {
    "email": "patient@medislot.com",
    "password": "patient123"
  }
  ```
- **Expected Status:** `200 OK` (Returns JWT token and user info)

### 4. Book Appointment
- **Method:** `POST`
- **URL:** `http://localhost:5000/api/v1/appointments`
- **Headers:** `Content-Type: application/json`, `Authorization: Bearer <PATIENT_JWT_TOKEN>`
- **Body:**
  ```json
  {
    "doctorId": "<DOCTOR_OBJECT_ID>",
    "date": "2026-12-10",
    "timeSlot": "10:00",
    "visitType": "video"
  }
  ```
- **Expected Status:** `201 Created` (Calculates fee as ₹400 for ₹500 fee doctor via 80% video rule, returns unique `appointmentNo`, and triggers async SMS reminder log)

### 5. Double Booking Test (Conflict)
- **Method:** `POST`
- **URL:** `http://localhost:5000/api/v1/appointments`
- **Headers:** `Content-Type: application/json`, `Authorization: Bearer <PATIENT_JWT_TOKEN>`
- **Body:** (Same doctorId, date, and timeSlot as step 4)
- **Expected Status:** `409 Conflict` (`"Doctor is already booked on this date at 10:00"`)

### 6. View My Appointments
- **Method:** `GET`
- **URL:** `http://localhost:5000/api/v1/appointments/my`
- **Headers:** `Authorization: Bearer <PATIENT_JWT_TOKEN>`
- **Expected Status:** `200 OK` (Sorted by date descending with populated doctor info)

### 7. Cancel Own Appointment
- **Method:** `PATCH`
- **URL:** `http://localhost:5000/api/v1/appointments/<APPOINTMENT_ID>/cancel`
- **Headers:** `Authorization: Bearer <PATIENT_JWT_TOKEN>`
- **Expected Status:** `200 OK` (`status: "cancelled"`)

### 8. Advance Appointment Status (Doctor Only)
- **Method:** `PATCH`
- **URL:** `http://localhost:5000/api/v1/appointments/<APPOINTMENT_ID>/status`
- **Headers:** `Content-Type: application/json`, `Authorization: Bearer <DOCTOR_JWT_TOKEN>`
- **Body:**
  ```json
  { "status": "checked-in" }
  ```
- **Expected Status:** `200 OK` (Strict progression: `booked` -> `checked-in` -> `in-consultation` -> `completed`)

### 9. Toggle Doctor Availability (Doctor Only - Cache Invalidation)
- **Method:** `PATCH`
- **URL:** `http://localhost:5000/api/v1/doctors/<DOCTOR_OBJECT_ID>`
- **Headers:** `Authorization: Bearer <DOCTOR_JWT_TOKEN>`, `Content-Type: application/json`
- **Body:**
  ```json
  { "isAvailable": false }
  ```
- **Expected Status:** `200 OK` (Invalidates `doctors:all` cache key; next `GET /doctors` returns `X-Cache: MISS`)

---

## 8. Viva & Evaluation Guide
- **Folder Structure:**
  - `backend/`: Node.js Express application with modular routes, controllers, models, and middleware.
  - `backend/models/`: Mongoose schemas for `User`, `Doctor`, and `Appointment` with compound indexes.
  - `backend/middleware/`: Global `requestLogger`, `authGuard` (JWT), `authorize` (roles), `validateAppointment`, and `errorHandler`.
  - `backend/events/`: Custom Node.js `EventEmitter` instance for non-blocking appointment notifications.
  - `backend/listeners/`: Asynchronous listener simulating SMS reminders.
  - `frontend/src/pages/`: `LoginPage`, `BookAppointmentPage` (live derived fee calculation), `MyAppointmentsPage` (client-side filtering), `DoctorPanel` (lazy-loaded).
  - `frontend/src/components/`: `NavBar`, `ProtectedRoute`, presentational `AppointmentCard` with status pill badge color mapping.
  - `frontend/src/context/`: `AuthContext` managing authentication state synchronized with `localStorage`.
