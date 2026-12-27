# Solid Geometry study site

Lightweight Arabic RTL educational website for Egyptian 2nd-year secondary Solid Geometry. Research study: 4 groups (High/Low × Video/3D), ~25 students each.

## Stack

- **frontend/** — React, Vite, TypeScript, Tailwind (RTL), React Router, TanStack Query, three, @react-three/fiber, @react-three/drei, @react-three/xr, KaTeX. Own git repo.
- **backend/** — NestJS, TypeScript, MongoDB (Mongoose), JWT, argon2, class-validator, multer, qrcode, exceljs, Swagger. Own git repo.
- Docker Compose at workspace root and `backend/docker-compose.yml` (MongoDB now; Caddy/HTTPS in milestone 7).
- Uploads on server disk. Videos: YouTube links only.
- Keep it simple: one Nest module per feature. No Redis, Kafka, CQRS, microservices.

## Rules

- Arabic only, full RTL, mobile first, IBM Plex Sans Arabic.
- Colors: navy `#1B304F`, teal `#17756F`, background `#F6F8FB`. Touch targets ≥ 44px.
- Students never see the other learning mode or their capacity label.
- Server enforces group membership and mode on every endpoint.
- Codes are random and non-sequential. QR URLs contain no personal data.
- Rate-limit login per student code (shared public IP).
- Lazy-load three.js so video groups never download it.
- Correct quiz answers never sent to the client before submission.
- If `/design/reference` exists, follow it; this spec wins on conflict.
- After each milestone: build, lint, tests, fix, commit, stop.
- If something is ambiguous, ask; do not invent.

## Commands

```bash
# MongoDB
docker compose up -d mongo

# Full stack
docker compose up -d --build

# Backend (from backend/)
cp .env.example .env   # Windows: copy .env.example .env
npm install
npm run start:dev
npm run build
npm run lint
npm test
npm run test:e2e

# Frontend (from frontend/)
npm install
npm run dev
npm run build
npm run lint
npm test
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:3000
- Swagger: http://localhost:3000/api
- Admin login: email/password from `backend/.env` (`ADMIN_EMAIL`, `ADMIN_PASSWORD`)

## Milestone checklist

- [x] 1. Scaffold both projects, Docker Compose, auth, groups, students
- [x] 2. Square pyramid 3D viewer to the full quality bar. Wait for approval.
  - Implemented for review at `/admin/viewer`. Cross-section is deferred until the other viewer items are approved.
- [x] 3. Lessons, video mode, student home and progress
- [x] 4. All remaining shapes, in small batches, stopping after each batch
- [x] 5. Quiz, question sets and results
- [x] 6. Admin dashboard, QR printing, usage log, export
- [x] 7. Load test, backups, deploy

## Reference site shapes (from public page source, 2026-12-27)

https://ar-spatial-geometry.pages.dev offers:

1. cube — المكعب
2. cuboid — متوازي المستطيلات
3. pyramid — الهرم الرباعي القائم
4. cone — المخروط الدائري القائم
5. cylinder — الأسطوانة الدائرية القائمة
6. sphere — الكرة
7. prism — المنشور الثلاثي القائم
8. tetrahedron — الهرم الثلاثي المنتظم
9. skew — المستقيمان المتخالفان

Spec also requires shapes it lacks: regular n-prisms (square/pentagonal/hexagonal), oblique prisms, regular n-pyramids, oblique pyramid, pyramid frustum, hollow cylinder, cone frustum, hemisphere, octahedron, dodecahedron, icosahedron, composite solids, solids of revolution, and lines/planes (parallel, intersecting, skew, perpendicular, dihedral). Do not copy its code or assets.

## Local seed (milestone 1)

On first backend start, if no admin exists, create one from env. Seed the 4 groups if none exist (random codes). Students are created by admin (manual or CSV). If no lessons exist, seed the published pyramid lesson for all 4 groups. Add a YouTube link in `/admin/lessons` before video groups can watch.
