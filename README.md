# template-database-schema

Blank database schema template: **Prisma 7** (PostgreSQL, multi-file schema), **Bun**, **TypeScript**, **Valibot** and **Biome**. Schema, migration and seed only; no server.

What is included:

- Multi-file Prisma schema in `prisma/`: the rules in `prisma/schema.prisma`, one model per file in `prisma/schema/`.
- Starter auth schema, the same as `template-typescript-back-end`: `User`, `Credential`, `Session` and `RefreshToken`.
- One migration, `prisma/migrations/0_init`, rewritten from the schema on every change (`prisma:init`) and checked in CI (`prisma:init:check`).
- Seed (`prisma:seed`) from a gitignored `src/seed/seed.json`: users with an argon2id `Credential`.
- `src/env.ts` (Valibot env check, preloaded by `bunfig.toml`) and `src/prisma.ts` (`createPrismaClient()`: adapter-pg, TLS, `TimeZone=UTC`).
- `compose.yaml` for a local PostgreSQL, and a GitHub Actions `validate` check on PRs into `staging` and `main`.

A back-end consumes this repo by fetching `prisma/` at a pinned commit and generating its own client from it.

## Quick Start

```bash
bun install
```

```bash
cp .env.example .env && cp src/seed/seed.example.json src/seed/seed.json
```

```bash
bun run db:up
```

```bash
bun run prisma:generate && bun run prisma:deploy && bun run prisma:seed
```

```bash
bun run check
```

## Changing the schema

1. Edit `prisma/schema/*.prisma` (follow the rules at the top of `prisma/schema.prisma`).
2. `bun run prisma:format && bun run prisma:init` rewrites `prisma/migrations/0_init/migration.sql`.
3. Review the diff of `0_init/migration.sql`: it is the migration of the change.
4. `bun run prisma:generate && bun run check`.
5. On a local database: `bun run prisma:reset` (drops and recreates it, then seeds).

## Database TLS

`DB_SSL=true` (required when `NODE_ENV=production`) verifies the server certificate. For a private CA (for example Amazon RDS), trust its bundle through `NODE_EXTRA_CA_CERTS`, set in the shell (Bun reads it when the process starts, before `src/env.ts` loads `.env`):

```bash
NODE_EXTRA_CA_CERTS=$HOME/rds-ca-bundle.pem bun run prisma:deploy
```

Never turn verification off (`DB_SSL=false` or `rejectUnauthorized: false`) to get past a certificate error. Local databases without TLS keep `DB_SSL=false`.

## Docs

[`AGENTS.md`](AGENTS.md): structure, commands, conventions, migration workflow and how to verify a change.
