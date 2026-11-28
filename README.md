# CareConnect: Healthcare Appointment and Patient Management System

**ITEC 116 Final Project: Systems Integration Backend Prototype**
Mangalindan, Kyana Lae D. · BSIT 4E

A working REST backend for CareConnect, built from the designs in Laboratory Activities 04–06:

| Lab | Design | Where it lives in this project |
|---|---|---|
| **Lab 04**: Database Design | 5 entities, ERD, data dictionary | `src/**/**.entity.ts` (TypeORM), `database/schema.sql` |
| **Lab 05**: REST API Design | 30 endpoints under `/api/v1`, status codes, standard error format | Controllers in each module, `src/common/filters/all-exceptions.filter.ts` |
| **Lab 06**: Authentication & Security | Login → JWT → protected resource → authorization (401 / 403), hashing, RBAC, input validation, rate limiting | `src/auth`, `src/common/guards`, `ValidationPipe`, `@nestjs/throttler` |

---

## Tech Stack

| Component | Technology |
|---|---|
| Backend framework | NestJS 10 |
| ORM | TypeORM 0.3 |
| Database | MySQL 8 (also works with MariaDB / XAMPP) |
| Authentication | JWT (`@nestjs/jwt`, `passport-jwt`) |
| Password hashing | bcrypt (`bcryptjs`) |
| Validation | `class-validator` + global `ValidationPipe` |
| API testing | Postman (collection in `postman/`) |
| Version control | Git & GitHub |

---

## Setup

### 1. Requirements
- Node.js 18 or newer
- MySQL 8 (or XAMPP's MySQL/MariaDB) running on port 3306

### 2. Create the database
In MySQL Workbench, phpMyAdmin or the MySQL shell:
```sql
CREATE DATABASE careconnect_db;
```

### 3. Install and configure
```bash
npm install
cp .env.example .env        
```
Edit `.env` and set `DB_USERNAME`, `DB_PASSWORD` and a long random `JWT_SECRET`.
(XAMPP default: `DB_USERNAME=root`, empty `DB_PASSWORD`.)

### 4. Create the tables and the demo data
```bash
npm run seed -- --fresh
```
This creates all tables from the entities and inserts the sample records from Lab 05.

| Role | Email | Password |
|---|---|---|
| Admin (healthcare staff) | admin@careconnect.com | Admin@123 |
| Doctor | ana.reyes@example.com | Doctor@123 |
| Doctor | mark.santos@example.com | Doctor@123 |
| Patient | juan@example.com | Patient@123 |
| Patient | maria@example.com | Patient@123 |

### 5. Run the server
```bash
npm run start:dev
```
API base URL: **http://localhost:3000/api/v1**

### 6. Test with Postman
1. Postman → **Import** → `postman/CareConnect.postman_collection.json`
2. Run the whole collection with the **Collection Runner** (or run the folders in order).
   - Folder **0. Auth** logs in as admin, doctor and patient and saves the tokens automatically.
   - Every request has test scripts, so the runner shows pass/fail for each one.
3. Reset the data any time with `npm run seed -- --fresh`.

> Login is rate limited to **10 attempts per minute**. If you run the full collection twice back-to-back, wait one minute before the second run.

---

## Database Design (Lab 04)

```mermaid
erDiagram
    PATIENT ||--o{ APPOINTMENT : books
    DOCTOR ||--o{ DOCTOR_SCHEDULE : has
    DOCTOR ||--o{ APPOINTMENT : handles
    DOCTOR_SCHEDULE ||--o{ APPOINTMENT : "is booked by"
    APPOINTMENT ||--o{ NOTIFICATION : triggers
    PATIENT ||--o{ NOTIFICATION : receives

    PATIENT {
        int PatientID PK
        varchar FirstName
        varchar LastName
        varchar Email UK
        varchar PhoneNumber
        varchar Password "bcrypt hash"
    }
    DOCTOR {
        int DoctorID PK
        varchar FirstName
        varchar LastName
        varchar Specialization
        varchar Email UK
        varchar PhoneNumber
        varchar Password "added - bcrypt hash"
    }
    DOCTOR_SCHEDULE {
        int ScheduleID PK
        int DoctorID FK
        date ScheduleDate
        time StartTime
        time EndTime
        varchar Status "Available / Unavailable"
    }
    APPOINTMENT {
        int AppointmentID PK
        int PatientID FK
        int DoctorID FK
        int ScheduleID FK
        date AppointmentDate
        time AppointmentTime
        varchar Status "Pending / Confirmed / Completed / Cancelled"
        varchar Reason
    }
    NOTIFICATION {
        int NotificationID PK
        int AppointmentID FK
        int PatientID FK
        varchar Message
        varchar NotificationType "SMS / Email"
        datetime SentDate
        varchar Status "Sent / Failed"
    }
    ADMIN {
        int AdminID PK
        varchar FirstName
        varchar LastName
        varchar Email UK
        varchar Password "bcrypt hash"
    }
```

Column names, types and sizes follow the Lab 04 data dictionary exactly (e.g. `PatientID INT(11) PK AUTO_INCREMENT`, `Email VARCHAR(100) NOT NULL UNIQUE`). JSON uses camelCase (`patientId`, `firstName`), as decided in Lab 05.

**Foreign-key delete rules**
| Relationship | On delete | Why |
|---|---|---|
| Patient → Appointment, Notification | CASCADE | Removing a patient account removes their records |
| Doctor → DoctorSchedule | CASCADE | A doctor's schedules go with the doctor |
| Doctor → Appointment | RESTRICT (409) | Appointment history must not be lost |
| DoctorSchedule → Appointment | RESTRICT (409) | A booked slot cannot be deleted |
| Appointment → Notification | CASCADE | Notifications belong to the appointment |

### Additions to the Lab 04 design
These were needed to implement the access rules from Labs 05 and 06:
1. **`Doctor.Password`**: Lab 05 gives doctors their own access level (e.g. *Doctor/Admin* on schedules), so doctors must be able to log in.
2. **`Admin` table**: Lab 05 assigns several endpoints to *Admin*, and Lab 06's login flow lists *Healthcare Staff*. Admin accounts are created by the seed script.
3. **Unique slot constraint** on `doctor_schedule (DoctorID, ScheduleDate, StartTime)` to prevent duplicate schedules.

---

## Authentication & Security (Lab 06)

```
Patient / Doctor / Staff → POST /auth/login → check credentials in DB
    ├─ invalid → 401 Unauthorized → login again
    └─ valid   → JWT token → request protected resource with "Authorization: Bearer <token>"
                   → authorization (role check)
                        ├─ not allowed → 403 Forbidden
                        └─ allowed     → server response
```

| Security measure (Lab 06) | Implementation |
|---|---|
| Password hashing | bcrypt, 10 salt rounds. Passwords are `select: false` and `@Exclude()`d, so they never appear in a response |
| JWT authentication | `POST /auth/login` returns a signed token (1-hour expiry). A global `JwtAuthGuard` protects every route except those marked `@Public()` |
| RBAC | `@Roles()` decorator + global `RolesGuard`, plus ownership checks in the services (a patient can only see and edit their own data) |
| Input validation | DTOs with `class-validator`. Unknown fields are rejected, and every error is listed in `errors[]` |
| Rate limiting | 10 login attempts per minute, 100 requests per minute overall → `429 Too Many Requests` |
| HTTPS | Handled at deployment (reverse proxy / hosting); the app itself runs on HTTP for local testing |

### Standard error response (Lab 05)
Every error, including validation, 401, 403, 404, 409 and 429, uses this shape:
```json
{
  "success": false,
  "statusCode": 409,
  "message": "Appointment conflict.",
  "errors": ["The selected doctor schedule is already occupied."],
  "timestamp": "2026-10-23T13:00:00.000Z"
}
```

---

## REST API: 32 Endpoints

Base path: `/api/v1`. Lab 05 endpoints #1–#30, plus 2 auth endpoints.

| # | Method | Endpoint | Description | Success | Errors | Access |
|---|---|---|---|---|---|---|
| A1 | POST | `/auth/login` | Log in, receive JWT | 200 | 400, 401, 429 | Public |
| A2 | GET | `/auth/profile` | Current user's profile | 200 | 401 | Authenticated |
| 1 | GET | `/patients?email=` | Get patients | 200 | 400, 401 | Authenticated¹ |
| 2 | GET | `/patients/{id}` | Get one patient | 200 | 401, 403, 404 | Authenticated¹ |
| 3 | POST | `/patients` | Register a patient | 201 | 400, 409 | Public |
| 4 | PATCH | `/patients/{id}` | Update selected fields | 200 | 400, 403, 404, 409 | Patient (own) / Admin |
| 5 | PUT | `/patients/{id}` | Replace patient data | 200 | 400, 403, 404, 409 | Patient (own) / Admin |
| 6 | DELETE | `/patients/{id}` | Delete a patient | 204 | 403, 404 | Admin |
| 7 | GET | `/doctors?specialization=` | Get doctors | 200 | 400, 401 | Authenticated |
| 8 | GET | `/doctors/{id}` | Get one doctor | 200 | 401, 404 | Authenticated |
| 9 | POST | `/doctors` | Add a doctor | 201 | 400, 403, 409 | Admin |
| 10 | PATCH | `/doctors/{id}` | Update selected fields | 200 | 400, 403, 404 | Admin |
| 11 | PUT | `/doctors/{id}` | Replace doctor data | 200 | 400, 403, 404 | Admin |
| 12 | DELETE | `/doctors/{id}` | Delete a doctor | 204 | 403, 404, 409 | Admin |
| 13 | GET | `/doctor-schedules?doctorId=&status=&scheduleDate=` | Get schedules | 200 | 400, 401 | Authenticated |
| 14 | GET | `/doctor-schedules/{id}` | Get one schedule | 200 | 401, 404 | Authenticated |
| 15 | POST | `/doctor-schedules` | Add a schedule | 201 | 400, 403, 404, 409 | Doctor (own) / Admin |
| 16 | PATCH | `/doctor-schedules/{id}` | Update selected fields | 200 | 400, 403, 404, 409 | Doctor (own) / Admin |
| 17 | PUT | `/doctor-schedules/{id}` | Replace schedule data | 200 | 400, 403, 404, 409 | Doctor (own) / Admin |
| 18 | DELETE | `/doctor-schedules/{id}` | Delete a schedule | 204 | 403, 404, 409 | Doctor (own) / Admin |
| 19 | GET | `/appointments?patientId=&doctorId=&status=&appointmentDate=` | Get appointments | 200 | 400, 401 | Authenticated¹ |
| 20 | GET | `/appointments/{id}` | Get one appointment | 200 | 401, 403, 404 | Authenticated¹ |
| 21 | POST | `/appointments` | Book an appointment | 201 | 400, 403, 404, 409 | Patient / Admin |
| 22 | PATCH | `/appointments/{id}` | Update selected fields | 200 | 400, 403, 404, 409 | Patient / Doctor / Admin |
| 23 | PUT | `/appointments/{id}` | Replace appointment data | 200 | 400, 403, 404, 409 | Patient / Doctor / Admin |
| 24 | DELETE | `/appointments/{id}` | Delete an appointment | 204 | 403, 404 | Patient / Doctor / Admin |
| 25 | GET | `/notifications?patientId=&appointmentId=&status=&notificationType=` | Get notifications | 200 | 400, 401 | Authenticated¹ |
| 26 | GET | `/notifications/{id}` | Get one notification | 200 | 401, 403, 404 | Authenticated¹ |
| 27 | POST | `/notifications` | Create a notification | 201 | 400, 403, 404 | System / Admin² |
| 28 | PATCH | `/notifications/{id}` | Update selected fields | 200 | 400, 403, 404 | System / Admin² |
| 29 | PUT | `/notifications/{id}` | Replace notification data | 200 | 400, 403, 404 | System / Admin² |
| 30 | DELETE | `/notifications/{id}` | Delete a notification | 204 | 403, 404 | Admin |

¹ Results are scoped by role: patients only see their own records, doctors only see appointments and notifications for their own patients, admins see everything.
² "System" is the appointments module, which creates a notification automatically whenever an appointment is booked, confirmed, rescheduled or cancelled.

### Business rules (systems integration between modules)
- **Booking** (`POST /appointments`) runs in a single database transaction. It checks that the patient, doctor and schedule exist, that the schedule belongs to that doctor, and that the date and time fall inside the slot. It then locks the schedule row, returns **409** if the slot is already taken, marks the schedule **Unavailable**, saves the appointment, and records a notification.
- **Cancelling** an appointment (or deleting an active one) sets the schedule back to **Available**.
- **Rescheduling** to another `scheduleId` frees the old slot and occupies the new one.
- Patients can reschedule or cancel their appointments but **cannot** set them to *Confirmed* or *Completed* (403). Doctors cannot reassign an appointment to another doctor.

---

## Project Structure
```
src/
├── main.ts                     # /api/v1 prefix, ValidationPipe, error filter, serializer
├── app.module.ts               # TypeORM (MySQL) config, global guards
├── common/
│   ├── decorators/             # @Public(), @Roles(), @CurrentUser()
│   ├── enums/                  # Role and status values
│   ├── filters/                # Lab 05 standard error response
│   ├── guards/                 # JwtAuthGuard (401), RolesGuard (403)
│   └── utils/helpers.ts        # bcrypt helpers, regex patterns
├── auth/                       # login, profile, JWT strategy
├── admins/                     # Admin (staff) entity
├── patients/                   # entity, DTOs, service, controller, module
├── doctors/
├── doctor-schedules/
├── appointments/               # booking logic, schedule locking, auto notifications
├── notifications/
└── database/seed.ts            # demo data (npm run seed -- --fresh)
database/schema.sql             # MySQL DDL exported from the entities
postman/CareConnect.postman_collection.json   # 69 requests, 125 assertions
```

---

## Pushing to GitHub
1. Create an empty repository on GitHub (no README), e.g. `careconnect-backend`.
2. In this folder:
```bash
git init
git add .
git commit -m "CareConnect backend: NestJS + TypeORM + MySQL + JWT"
git branch -M main
git remote add origin https://github.com/<your-username>/careconnect-backend.git
git push -u origin main
```
`.env` and `node_modules/` are in `.gitignore`, so your database password and JWT secret are not uploaded.

---

## Requirements Checklist (Final Project §3)

| Requirement | Status |
|---|---|
| 3.1 User login | ✅ `POST /auth/login` (admin, doctor, patient) |
| 3.1 JWT authentication (login returns a token) | ✅ |
| 3.1 Protected routes reject requests without a valid token | ✅ Global guard → 401 |
| 3.1 Password hashing | ✅ bcrypt |
| 3.1 Input validation | ✅ DTOs + `ValidationPipe` |
| 3.2 At least 2 CRUD modules | ✅ 5 modules: Patients, Doctors, Doctor Schedules, Appointments, Notifications |
| 3.3 At least 20 endpoints | ✅ 32 endpoints |
| 3.3 GET, POST, PUT/PATCH, DELETE | ✅ All five methods used |
| 3.3 Resource URIs, correct methods and status codes | ✅ Follows the Lab 05 URI rules |
| 3.4 MySQL database working | ✅ |
| 3.4 TypeORM entity for every table | ✅ 6 entities |
| 3.4 Entity relationships configured | ✅ `@OneToMany` / `@ManyToOne` with FK constraints |
| 3.4 PKs, FKs, normalization | ✅ Matches the Lab 04 data dictionary |
| API testing with Postman | ✅ Collection with test scripts |
| Git & GitHub | ✅ See "Pushing to GitHub" |

---

## Troubleshooting
- **Cannot connect to MySQL:** make sure MySQL/XAMPP is running on port 3306 and the credentials in `.env` are correct.
- **Unknown database `careconnect_db`:** create it first with `CREATE DATABASE careconnect_db;`
- **429 Too Many Requests on login:** wait one minute (limit is 10 attempts per minute).

---

## Quick API Example
```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@careconnect.com","password":"Admin@123"}'
```
Use the returned token as `Authorization: Bearer <token>` on protected routes.

---

## Available Scripts
| Command | What it does |
|---|---|
| `npm run start:dev` | Start the server in watch mode |
| `npm run build` | Compile the project to `dist/` |
| `npm run start:prod` | Run the compiled build |
| `npm run seed` | Create demo data |
| `npm run seed:fresh` | Reset tables and reload demo data |
