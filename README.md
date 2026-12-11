# School Management

A **Modular Monolithic** School Management application built with **Next.js App Router**, **TypeScript (Strict Mode)**, **Tailwind CSS v4**, **shadcn/ui**, **PostgreSQL**, **Prisma ORM 7**, and **Better Auth**.

---

## Project Architecture

```text
School Management/
├── public/
│   ├── images/
│   ├── icons/
│   │   └── favicon.svg
│   └── uploads/
│
├── docs/
│   ├── REQUIREMENTS.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE_SCHEMA.md
│   ├── AUTHENTICATION.md
│   ├── API_DOCUMENTATION.md
│   └── PROJECT_STATUS.md
│
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── generated/              # Generated Prisma Client (gitignored)
│
├── src/
│   ├── app/
│   │   ├── (public)/
│   │   ├── (auth)/
│   │   ├── (dashboard)/
│   │   │   ├── admin/
│   │   │   ├── accountant/
│   │   │   ├── teacher/
│   │   │   └── guardian/
│   │   ├── api/
│   │   │   └── auth/[...all]/
│   │   ├── icon.svg
│   │   ├── layout.tsx
│   │   └── globals.css
│   │
│   ├── components/
│   │   ├── ui/
│   │   ├── shared/
│   │   └── layouts/
│   │
│   ├── features/
│   │   ├── auth/
│   │   ├── students/
│   │   ├── guardians/
│   │   ├── teachers/
│   │   ├── academics/
│   │   ├── admissions/
│   │   ├── finance/
│   │   ├── examinations/
│   │   ├── notices/
│   │   ├── reports/
│   │   └── settings/
│   │
│   ├── lib/
│   ├── hooks/
│   ├── services/
│   ├── actions/
│   ├── types/
│   ├── config/
│   └── constants/
│
├── .env.example
├── AGENTS.md
├── components.json
├── prisma.config.ts
├── package.json
└── README.md
```

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

```bash
cp .env.example .env
```

Update `.env` with your PostgreSQL `DATABASE_URL`, a generated `BETTER_AUTH_SECRET` (`openssl rand -base64 32`), `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`, and optional Resend credentials (`RESEND_API_KEY`, `EMAIL_FROM`).

### 3. Generate Prisma Client & Run Migrations

```bash
npm run db:generate
npm run db:migrate        # Development
npm run db:migrate:deploy # Production / CI
```

### 4. Local Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build the production bundle |
| `npm run start` | Start the production server |
| `npm run typecheck` | Run TypeScript strict type checking (`tsc --noEmit`) |
| `npm run lint` | Run ESLint across the workspace |
| `npm run db:generate` | Generate Prisma Client into `prisma/generated/client` |
| `npm run db:validate` | Validate `prisma/schema.prisma` |
| `npm run db:migrate` | Run `prisma migrate dev` |
| `npm run db:migrate:deploy` | Apply migrations with `prisma migrate deploy` |
| `npm run db:studio` | Open Prisma Studio |

---

## Documentation

- [Authentication & Authorization Setup](./docs/AUTHENTICATION.md)
