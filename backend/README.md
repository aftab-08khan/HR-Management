# PeopleOS backend

Fastify API service for the PeopleOS portal. Run it from the repository root with `npm run dev:backend`, or start both apps with `npm run dev`.

The API listens on `127.0.0.1:4000` by default. `GET /health/live` checks that the process is up. `GET /health/ready` and `GET /api/health/mongodb` check MongoDB connectivity. `GET /api/config` returns only boolean feature-configuration flags. `npm run build` checks backend module syntax and Fastify route registration before building the frontend.

The root `.env.local` is loaded when you start both workspaces from the root, or when you start either workspace directly. Copy the root `.env.example` there when you are ready to configure MongoDB. The service can start without MongoDB credentials; its database readiness check reports `MONGODB_NOT_CONFIGURED` until `MONGODB_URI` is supplied.

The HR API handlers and supporting domain modules live under `src/api/` and `src/lib/`. The frontend proxies those same-origin `/api/*` calls to this service. NextAuth sign-in remains in `frontend/app/api/auth/`; the backend validates the signed session JWT using the shared `NEXTAUTH_SECRET`.
