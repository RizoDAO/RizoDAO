# 🌀 RIZO — Web3 Beauty Platform for the Latin Curly Hair Community

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Stellar](https://img.shields.io/badge/Stellar-Network-7B7BF7?style=flat-square&logo=stellar)](https://stellar.org/)
[![Vercel Deployment](https://img.shields.io/badge/Deployed-Vercel-black?style=flat-square&logo=vercel)](https://rizo-dao.vercel.app)
[![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?style=flat-square&logo=prisma)](https://www.prisma.io/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-CSS-38B2AC?style=flat-square&logo=tailwind-css)](https://tailwindcss.com/)
[![Resend](https://img.shields.io/badge/Email-Resend-black?style=flat-square&logo=resend)](https://resend.com/)

> Beauty meets Web3. Shop, connect with professionals, and earn  
> on-chain loyalty tokens — powered by Stellar Network, invisibly.

🌐 **Demo en vivo (Vercel):** [https://rizo-dao.vercel.app](https://rizo-dao.vercel.app)

---

## 🌟 What is RIZO?

RIZO is a full-stack Web3 platform built exclusively for the **50M+ Latin women with curly, wavy, and afro-textured hair** across Mexico and Latin America.

The platform brings together three core pillars:

- **Community** — A social feed where users share curl routines, transformations, follow creators, and write reviews. Every action earns $RIZO tokens.
- **Marketplace** — A curated store with products from Mexican and Latin American brands, specifically selected for curly hair. Pay with USDC on Stellar Network.
- **Professionals** — A directory of certified curl specialists and stylists with on-chain verification. Book appointments and pay with $RIZO tokens.

---

## ✨ Key Features

- 🔐 **Invisible Blockchain** — Users register with email only. A Stellar wallet is created automatically in the background — no crypto knowledge or seed phrases required.
- ⚡ **Real Stellar Payments** — USDC transactions confirmed in ~3 seconds with negligible fees ($0.00001).
- 🪙 **$RIZO Token System** — On-chain loyalty built on Stellar Soroban contracts. Earn tokens by engaging, reviewing, and shopping.
- 📜 **Stylist Soulbound Tokens (SBT)** — Non-transferable on-chain credentials issued via Soroban smart contracts to verify curl specialist expertise.
- 💌 **Transactional Email System** — Asynchronous notifications powered by Resend (order confirmations, receipts, and secure password recovery).
- 👥 **Social Relations & Follow System** — Follow and discover favorite community members and stylists with custom feed views.
- 💇 **Curl Type Matching** — Products and routines filtered by curl pattern (2A–4C), porosity, thickness, and length.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router), TypeScript, React 19, Tailwind CSS |
| Backend & API | Next.js API Routes, Zod Validation, Redis-backed Rate Limiting (Upstash, in-memory fallback) |
| Database & ORM | PostgreSQL ([Neon](https://neon.tech) in production, Docker Compose local), Prisma ORM |
| Blockchain & Contracts | Stellar Horizon SDK + Soroban Smart Contracts (`rizo-sbt`, `rizo-loyalty` in Rust) |
| Payments & Tokens | USDC on Stellar Testnet + Custom Soulbound Tokens (SBT) |
| Auth & Security | NextAuth v4, Accesly, bcrypt password hashing |
| Communications | Resend (React Email components) |
| Deployment | [Vercel Demo](https://rizo-dao.vercel.app) (CI/CD with Webpack build pipeline) |

---

## 🚀 Getting Started

### Prerequisites

- Node.js 20.9+
- npm, pnpm, or yarn
- Docker & Docker Compose (for local database & cache) OR a remote PostgreSQL instance ([Neon](https://neon.tech))
- Rust & Cargo (to run Soroban smart contract tests)
- Stellar Testnet account

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/RizoDAO/RizoDAO.git
   cd RizoDAO
   ```

2. **Install dependencies** (`prisma generate` runs automatically on `postinstall`):
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   ```bash
   cp .env.example .env.local
   ```
   Fill in every value in `.env.local`. See [Environment variables](#-environment-variables) below.

4. **Start a local database** (skip this step if you use Neon):
   ```bash
   docker compose up -d
   ```

   This also starts a local Redis instance on port 6379 (see `docker-compose.yml`).
   The app works without Redis — rate-limit counters fall back to in-process memory,
   which is fine for development. To use it locally, set the env vars in `.env.local`:
   ```
   UPSTASH_REDIS_REST_URL=http://localhost:6379   # or your Upstash endpoint
   UPSTASH_REDIS_REST_TOKEN=<token>
   ```
   On Vercel, set these to your [Upstash](https://console.upstash.com) Redis REST
   credentials to enforce limits across all serverless instances.

5. **Run migrations and seed the catalog:**
   ```bash
   npx prisma migrate dev
   npm run seed
   ```

6. **Start the dev server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

### Running the Soroban contract tests

```bash
cargo test --manifest-path contracts/rizo-loyalty/Cargo.toml
cargo test --manifest-path contracts/rizo-sbt/Cargo.toml
```

---

## 🔑 Environment Variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | ✅ | PostgreSQL connection string (Neon or local Docker) |
| `NEXTAUTH_SECRET` | ✅ | Random 32+ character string (`openssl rand -base64 32`) |
| `NEXTAUTH_URL` | ✅ | Base URL of the app, e.g. `http://localhost:3000` |
| `STELLAR_ENCRYPTION_KEY` | ✅ | Exactly 32 characters, used to encrypt user wallet secrets |
| `STELLAR_ISSUER_PUBLIC_KEY` / `STELLAR_ISSUER_SECRET_KEY` | ✅ | Funded Stellar keypair (testnet or mainnet, matching `STELLAR_NETWORK`) |
| `NEXT_PUBLIC_RIZO_WALLET_ADDRESS` | ✅ | Store wallet that receives USDC payments |
| `UPSTASH_REDIS_REST_URL` | ➖ | Upstash Redis REST endpoint — enables shared rate limiting across serverless instances |
| `UPSTASH_REDIS_REST_TOKEN` | ➖ | Upstash Redis REST token (paired with the URL above) |
| `STELLAR_NETWORK` | ➖ | `testnet` (default) or `mainnet`. **Switching this one variable changes every Stellar client**: Horizon URL, Soroban RPC URL, network passphrase, and USDC issuer. Friendbot funding is automatically disabled on mainnet. |
| `STELLAR_ASSET_CODE` | ➖ | Asset code for the loyalty token (default: `RIZO`) |
| `LOYALTY_CONTRACT_ID` / `NEXT_PUBLIC_LOYALTY_CONTRACT_ID` | ➖ | Deployed `rizo-loyalty` contract ID |
| `SBT_CONTRACT_ID` | ➖ | Deployed `rizo-sbt` contract ID |
| `RESEND_API_KEY` / `EMAIL_FROM` | ➖ | Transactional email via Resend |

> **Network URLs are no longer configurable individually.** `lib/stellarConfig.ts` derives Horizon URL, Soroban RPC URL, USDC issuer, and the block explorer base URL from `STELLAR_NETWORK` alone. The old `STELLAR_HORIZON_URL` variable is no longer read.

Never commit `.env`, `.env.local` or any file with real secrets.

---

## 🗂️ Project Structure

```
app/            Next.js App Router pages and API routes (app/api/*)
components/     React components grouped by feature (tienda, agenda, feed, tokens…)
contracts/      Soroban smart contracts in Rust (rizo-loyalty, rizo-sbt)
hooks/          React hooks (wallet, Stellar payments, tokens)
lib/            Server utilities: auth, Stellar clients, validation, rate limiting, email
prisma/         Database schema, migrations and seed
store/          Zustand stores (cart, tokens)
```


---

## 💳 Recargar saldo: USDC on-ramp with SEP-24

Users can fund their wallet with USDC from fiat (MXN) through a SEP-24 interactive deposit flow. The flow uses Stellar's standard SEP-10 authentication + SEP-24 interactive deposit protocol against a Testnet anchor.

### Flow

1. **SEP-10 authentication** — the wallet requests a challenge from the anchor's `WEB_AUTH_ENDPOINT`, validates it with `WebAuth.readChallengeTx()`, signs it via Freighter, and submits it to obtain a JWT.
2. **Initiate deposit** — with the JWT, the app calls `POST /sep24/transactions/deposit/interactive` with `asset_code`, `account`, `amount` and `lang=es`.
3. **Interactive UI** — the anchor returns an interactive URL. The user completes KYC and the fiat payment in the anchor's hosted page (opened in a new tab).
4. **Status polling** — the app polls `GET /sep24/transaction?id=...` every 5 seconds until the transaction reaches a terminal status (`completed`, `error`, `expired`, `refunded`).
5. **Balance refresh** — on `completed`, the app re-fetches `/api/user/balances` (which reads Horizon Testnet live) to show the new USDC balance.

All pending and error states are displayed in Spanish.

### Entry points

- **Checkout** (`app/(main)/checkout/page.tsx`) — "Recargar saldo" button in the balance card and in the insufficient-balance notice.
- **Profile** (`components/profile/PerfilPage.tsx`) — "Recargar saldo" button in the "Mis tokens" card (own profile only).

Both open the shared `components/wallet/RecargarSaldoModal.tsx`, which encapsulates the entire SEP-24 flow.

### Environment variables

| Variable | Default | Description |
|---|---|---|
| `NEXT_PUBLIC_SEP24_ANCHOR_DOMAIN` | `testanchor.stellar.org` | Anchor domain (SEP-24) |
| `NEXT_PUBLIC_SEP24_ASSET_CODE` | `USDC` | Asset code to deposit (e.g. `USDC` or `SRT` on Testnet) |

The anchor endpoints (`WEB_AUTH_ENDPOINT`, `TRANSFER_SERVER_SEP0024`, `SIGNING_KEY`) are defined in `lib/sep24.ts` and match `testanchor.stellar.org`.

### Testnet notes

- The anchor is **`testanchor.stellar.org`** (SDF's SEP-24 reference anchor). It supports `USDC`, `SRT` and `native` deposits.
- The user's Stellar account must have a **USDC trustline** before the anchor can send USDC. The app can add it via `lib/stellarService.ts` (`addUSDCTrustline`).
- On `testanchor.stellar.org`, the **USDC** deposit currently fails with an anchor-side `HostError: Error(Contract, #10)` during the on-chain transfer. The same flow with **SRT** completes end-to-end (verified: 4.74 SRT received on-chain). To test the full flow on Testnet, set `NEXT_PUBLIC_SEP24_ASSET_CODE=SRT` and add an SRT trustline.
- The interactive reference UI is in English; the app's own status messages and error states are in Spanish.


---

## 🗺️ Roadmap

The project is moving from a Testnet demo to a production-ready platform:

1. **Contract hardening** — admin-only minting, transfers and burns in `rizo-loyalty`.
2. **Mainnet readiness** — single network configuration, real USDC on-ramp (SEP-24), trustline handling.
3. **Product & quality** — automated tests in CI, stylist SBT request flow, appointment emails, accessibility.

Each item is tracked as a GitHub issue. Open issues labeled `Stellar Wave` are part of the [Stellar Wave Program on Drips](https://www.drips.network/wave/stellar).

---

## 🤝 Contributing

We welcome contributions! Read [CONTRIBUTING.md](CONTRIBUTING.md) for setup, branch naming, PR rules and how to earn rewards through **Drips Wave**.

---

## 📄 License

RIZO is released under the [MIT License](LICENSE).
