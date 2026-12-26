# Next.js 16 Learning Hub (`next-learning-app`)

Aplicație fullstack construită cu **Next.js 16 (App Router + `proxy.ts`)**, **React 19**, **TypeScript 5**, **Prisma + SQLite** și **JWT (`jose` + `bcryptjs`)**.

## Funcționalități implementate

- **Autentificare & Securitate**
  - Înregistrare, autentificare (`/login`), logout și resetare parolă (`/forgot-password`, `/reset-password`) cu hashing `bcryptjs`, cookie `httpOnly` (`sameSite: 'strict'`) și rate limiting (`src/lib/rateLimit.ts`).
  - Protecție rute prin [`src/proxy.ts`](src/proxy.ts) și verificare live a sesiunii + rolului din DB prin [`src/lib/session.ts`](src/lib/session.ts).
- **Blog CRUD, Căutare, Paginare & Like/Comentarii (`/posts`, `/posts/[id]`)**
  - Căutare server-side după titlu/conținut/autor, sortare (`newest` / `popular`) și paginare via query params (`?q=&sort=&page=`).
  - Imagine cover opțională (`https://...`) validată pe server sau generată automat.
  - Like-uri optimiste, comentarii și controale de editare/ștergere bazate pe proprietar (`authorId`) sau rol `ADMIN`.
- **Asistent AI pentru articole (`/api/ai`)**
  - Integrare **Gemini API** (când `GEMINI_API_KEY` este configurat) cu **fallback inteligent local** pentru generare titlu, extindere articol și corectare/îmbunătățire stil, protejată cu rate limiting.
- **Profil Utilizator (`/profile`, `/api/me`)**
  - Editare nume afișat (`PATCH /api/me`), upload avatar raster validat (`PUT /api/me/avatar`), schimbare parolă, statistici de activitate și lista articolelor proprii.
- **Calculator & Hub Economic (`/calculator`)**
  - Calculator matematic cu parser recursive-descent sigur (fără `eval`/`Function`), convertor binar/hex/octal pe 8/16/32 biți și hub financiar cu curs valutar live (`/api/exchange-rates`) și grafic SVG interactiv.
- **Utilizatori & Concepte Next.js (`/users`, `/about`)**
  - Server Components cu fetch asincron și rute dinamice `[id]`.

## Variabile de mediu (`.env`)

Creează sau actualizează fișierul `.env` în rădăcina `next-learning-app/`:

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="schimba-cu-un-secret-lung-de-minim-32-caractere"

# Opțional — activează răspunsurile reale Gemini pentru /api/ai
GEMINI_API_KEY=""
GEMINI_MODEL="gemini-2.5-flash"
```

## Configurare și rulare locală

```bash
# 1. Instalare dependențe
pnpm install

# 2. Generare client Prisma & migrare SQLite
pnpm exec prisma migrate dev

# 3. Populare inițială cu articole demo (opțional)
pnpm run seed

# 4. Pornire server de dezvoltare
pnpm dev
```

## Scripturi disponibile

| Comandă | Descriere |
|---|---|
| `pnpm dev` | Pornește serverul Next.js în modul development |
| `pnpm build` | Construiește aplicația pentru producție |
| `pnpm start` | Pornește build-ul de producție |
| `pnpm lint` | Rulează verificarea ESLint |
| `pnpm test` | Rulează suita de teste unitare (`node --test`) |
| `pnpm run seed` | Execută scriptul idempotent `prisma/seed.ts` |
