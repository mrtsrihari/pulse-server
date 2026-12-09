# PulseWorks AI — Server (REST API)

The backend of PulseWorks AI: a Node.js + Express REST API with MongoDB (Mongoose).
It handles authentication, tasks, file attachments, the activity feed and admin-only user management.

> **Live API:** `https://<your-server-url>/api/v1`
> **Health check:** `https://<your-server-url>/api/v1/health` → `{ "success": true, "status": "ok" }`
> **Front-end repo / URL:** `https://<your-client-url>`

---

## Tech stack

| Purpose | Library |
|---|---|
| Web server / routing | Express 4 |
| Database | MongoDB + Mongoose 8 |
| Password hashing | bcryptjs (bcrypt algorithm, 12 salt rounds) |
| Auth tokens | jsonwebtoken (JWT), sent in an HTTP-only cookie |
| File uploads | multer (PNG/JPG, max 5 MB) |
| Misc | cors, cookie-parser, dotenv, morgan |

---

## Folder structure

```
server/
├── config/        env.js (reads .env), db.js (Mongo connection), constants.js
├── controllers/   authController, taskController, activityController, adminController
├── middleware/    auth.js (verify JWT), requireRole.js (RBAC → 403),
│                  upload.js (multer + file checks), errorHandler.js
├── models/        User.js, Task.js (with attachment sub-documents), Activity.js
├── routes/        authRoutes, taskRoutes, activityRoutes, adminRoutes
├── utils/         ApiError.js, asyncHandler.js
├── scripts/       seed.js (demo data), smoke-test.js (API tests)
├── uploads/       uploaded files are stored here
├── app.js         Express app: middleware + routes
└── index.js       Entry point: connect to MongoDB, then start listening
```

---

## Environment variables

Create a `.env` file (copy `.env.example`). **Never commit `.env`.** On a hosting platform, add these in its dashboard instead.

| Variable | Example | What it does |
|---|---|---|
| `PORT` | `5000` | Port to listen on. Most hosts set this for you. |
| `NODE_ENV` | `production` | Turns on secure cookies and hides internal error details. |
| `MONGO_URI` | `mongodb+srv://user:pass@cluster0.xxxx.mongodb.net/pulseworks` | MongoDB connection string (MongoDB Atlas for deployment). |
| `JWT_SECRET` | *(a long random string)* | Signs login tokens. **Required in production.** |
| `JWT_EXPIRES_IN` | `7d` | How long a login lasts. |
| `CLIENT_URL` | `https://pulseworks.vercel.app` | Deployed front-end URL (CORS allow-list). Comma-separate several URLs. No trailing slash needed. |
| `COOKIE_SAMESITE` | `none` | Use `none` when the client and API are on **different domains**. Use `lax` for local dev. |
| `ADMIN_EMAILS` | `admin@college.edu` | Emails that get the `admin` role when they sign up. |

Generate a strong secret:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

---

## Run locally

```bash
cd server
npm install
cp .env.example .env     # Windows: copy .env.example .env
npm run seed             # optional: demo users + tasks (this wipes existing data)
npm run dev              # http://localhost:5000 (auto-restarts with nodemon)
```

| Script | What it does |
|---|---|
| `npm start` | Start the server (used in production) |
| `npm run dev` | Start with nodemon for development |
| `npm run seed` | Reset the database and add demo data |
| `npm test` | API smoke test (auth, CRUD, uploads, RBAC) against an in-memory MongoDB |

**Demo accounts** (after `npm run seed`):

| Role | Email | Password |
|---|---|---|
| admin | admin@college.edu | Admin@1234 |
| member | member@college.edu | Member@1234 |

---

## Deployment (Render example; Railway and others are similar)

1. **Database:** create a free MongoDB Atlas cluster. Under *Network Access*, allow `0.0.0.0/0` so your host can connect. Copy the connection string into `MONGO_URI`.
2. **New Web Service** → connect the repo → set **Root Directory** to `server`.
3. **Build command:** `npm install` **Start command:** `npm start`
4. Add the environment variables from the table above, including `NODE_ENV=production`, `COOKIE_SAMESITE=none` and `CLIENT_URL=<your deployed client URL>`.
5. Deploy, then open `/api/v1/health` to confirm it's running.
6. (Optional) Seed the live database once: run `npm run seed` locally with `MONGO_URI` pointing at Atlas.

> ⚠️ **Uploaded files on free hosting:** Render's free disk is temporary, so files in `uploads/` disappear on every redeploy or restart, while the task still lists them. For a permanent setup, attach a persistent disk or move the files to cloud storage (Cloudinary, S3).

> ℹ️ Free Render services sleep when idle. The first request after a break can take about 30–50 seconds.

---

## API reference

Base URL: `/api/v1`. Successful responses look like `{ "success": true, ... }`. Errors look like `{ "success": false, "message": "..." }`.

Authentication uses the HTTP-only cookie `pw_token`. API tools like Postman can instead send the `token` returned by login as `Authorization: Bearer <token>`.

### Auth
| Method | Endpoint | Access | Body / notes |
|---|---|---|---|
| POST | `/auth/signup` | Public | `{ name, email, password }`, password ≥ 8 chars → **201** |
| POST | `/auth/login` | Public | `{ email, password }` → **200**, or **401** "Invalid email or password" |
| POST | `/auth/logout` | Logged in | Clears the cookie |
| GET | `/auth/me` | Logged in | Current user (no password) |

### Tasks
| Method | Endpoint | Body / notes |
|---|---|---|
| GET | `/tasks` | Filters: `?status=todo\|doing\|done&priority=low\|medium\|high\|urgent&q=text` |
| POST | `/tasks` | `{ title (3–120 chars), description, status, priority, dueDate: "dd-mm-yyyy" }` → **201** |
| GET | `/tasks/:id` | Single task with `attachments[]` |
| PATCH | `/tasks/:id` | Any of the fields above |
| DELETE | `/tasks/:id` | Also deletes the task's files |
| POST | `/tasks/:id/attachments` | `multipart/form-data`, field name **`file`**; PNG/JPG ≤ 5 MB → **201** |
| DELETE | `/tasks/:id/attachments/:attachmentId` | Remove one file |
| GET | `/tasks/:id/attachments/:attachmentId/file` | View / download the file |
| POST | `/tasks/:id/summary` | Simulated AI summary |
| POST | `/tasks/:id/ask` | `{ question }` → `{ answer, sources[] }` |

All task routes require login. Members can only reach their own tasks; another user's task returns **404**. Admins can open any task.

### Activity & Admin
| Method | Endpoint | Access | Notes |
|---|---|---|---|
| GET | `/activity` | Logged in | Recent actions, `?limit=20` |
| GET | `/admin/users` | **Admin only** | `?page=1&limit=10` → `{ data, pagination }`. Members get **403 Forbidden** |

### Status codes used
`200` OK · `201` Created · `400` Validation error · `401` Not logged in / bad credentials · `403` Wrong role · `404` Not found · `500` Server error

---

## Security notes

- Passwords are hashed with bcrypt and a salt before saving. The hash is never returned by the API (`select: false` + `toJSON` strips it).
- The JWT holds only the user id and role. It lives in an **HTTP-only** cookie, so page JavaScript can't read it, which protects it from XSS attacks.
- Login gives the same error for an unknown email and a wrong password, so attackers can't find out which accounts exist.
- RBAC is enforced on the server (`requireRole('admin')`), not just hidden in the UI.
- Uploads are checked by MIME type, file extension, the file's real signature (magic bytes) and size. Stored files get random names.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Browser shows a **CORS error** | `CLIENT_URL` must exactly match the front-end origin (`https://…`, no path). Redeploy after changing it. |
| Login succeeds but the next page sends you back to Login | Set `COOKIE_SAMESITE=none` and `NODE_ENV=production`, and make sure both sites use **https**. |
| Still logged out in **Safari / incognito** | These block cross-site cookies. Put both sites on the same parent domain (e.g. `app.example.com` + `api.example.com`) or test in normal Chrome. |
| `MongooseServerSelectionError` | Atlas Network Access must allow `0.0.0.0/0`, and the password in `MONGO_URI` must be URL-encoded. |
| `JWT_SECRET must be set in production` | Add `JWT_SECRET` to the host's environment variables. |
