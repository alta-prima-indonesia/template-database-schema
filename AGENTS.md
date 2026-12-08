# AGENTS.md

Map of this repository for AI agents. Keep it short and factual. Update it in the same PR as any change that makes it wrong.

## Summary

Database schema template. It holds the Prisma 7 schema (multi-file), the single migration `0_init` and the seed. It has no server. A back-end (for example one made from `template-typescript-back-end`) fetches `prisma/` at a pinned commit and generates its client from it. The starter models are the auth schema of `template-typescript-back-end`: `User`, `Credential`, `Session`, `RefreshToken`.

## Structure

| Path                     | Purpose                                                                                            |
| ------------------------ | -------------------------------------------------------------------------------------------------- |
| `prisma/schema.prisma`   | Generator, datasource and the schema rules (naming, `uuid(7)` ids, `Timestamptz(3)`, field groups) |
| `prisma/schema/*.prisma` | One model per file; enums in `enums.prisma`                                                        |
| `prisma/migrations/`     | One migration only: `0_init`, regenerated on every schema change (see Migration workflow)          |
| `prisma.config.ts`       | Prisma CLI config: schema folder, migrations path, seed command                                    |
| `src/env.ts`             | Valibot env check, preloaded by `bunfig.toml` before every `bun run`                               |
| `src/prisma.ts`          | `createPrismaClient()` for the seed and scripts (adapter-pg, `TimeZone=UTC`)                       |
| `src/seed/`              | Seed (`index.ts`; users from gitignored `seed.json`, see `seed.example.json`)                      |
| `scripts/`               | Bun install, dependency upgrade and check                                                          |
| `compose.yaml`           | Local PostgreSQL (`bun run db:up`)                                                                 |
| `src/generated/`         | Generated Prisma client. Gitignored. Never edit                                                    |

## Commands

The canonical commands live in `.agent/profile.yml` -> `commands`. Copy them here for humans.
Every command needs `DATABASE_URL` and `DB_SSL` (copy `.env.example` to `.env`).

| Step      | Command                                                       |
| --------- | ------------------------------------------------------------- |
| Install   | `bun install --frozen-lockfile && bun run prisma:generate`    |
| Lint      | `bun run lint`                                                |
| Typecheck | `bun run typecheck`                                           |
| Test      | `bun test` (script only; profile `commands.test` stays empty) |
| Build     | none                                                          |

`bun run check` runs generate, typecheck, lint, `prisma:validate` and `prisma:init:check`. None of them connects to a database.

## Conventions

- Schema rules are the comment block at the top of `prisma/schema.prisma`. Follow them for every model: field groups in the order Base, Attributes, FK, Relations One, Relations Many, Behaviors.
- One model per file in `prisma/schema/`, kebab-case file name.
- Keep Prisma's default constraint names: the back-end maps P2002 / P2003 to a field name from them.
- TypeScript: `@/` alias, named exports, Biome (`biome.jsonc`) for format and lint. `console.*` is allowed only in CLI entrypoints (`scripts/`, `src/seed/`).
- Read config through `src/env.ts`. A new variable goes in `src/env.ts` and `.env.example`.
- Commits: `[TYPE] lowercase imperative summary` (`FEAT`, `FIX`, `REFACTOR`, `PERF`, `DOCS`, `CHORE`, ...).
- Branch flow: feature branch -> PR into `development` -> PR `development` -> `staging` -> PR `staging` -> `main`. Every promotion goes through a PR that a human merges.

## Sensitive areas

Agents flag any change here in the PR.

- **Schema and migrations (`prisma/`).** Schema design quality comes first: correct types, constraints, relations, indexes and naming per the rules in `prisma/schema.prisma`. Once a project made from this template has data, changes must be additive only: new tables, new nullable or defaulted columns, new indexes. No drop, rename, type narrowing or new `NOT NULL` without default. A rewritten `0_init` and no other migration folder is the intended state, not a violation.
- **Destructive scripts.** Never run `prisma:reset` (`migrate reset --force`) or `maintain-loop` (deletes `node_modules` and `bun.lock`) outside a local or scratch database.
- **Seed.** `src/seed/seed.json` holds plaintext passwords. Never commit it.
- **`src/env.ts` and `src/prisma.ts`.** TLS (`DB_SSL`) and the UTC session time zone. Never disable certificate verification.
- **Contract with the back-end.** A schema change reaches a back-end only when it bumps its pinned commit. Note the impact on the back-end in the PR.

## Migration workflow

This repo keeps exactly one migration, `prisma/migrations/0_init/migration.sql`, the whole schema as SQL. A schema change is folded into `0_init` instead of adding a timestamped migration:

1. Edit the schema in `prisma/schema/`.
2. `bun run prisma:format && bun run prisma:init` (no database needed).
3. Review the diff of `0_init/migration.sql`; it is the migration of the change.
4. `bun run prisma:generate && bun run check`. `prisma:init:check` fails when `0_init` does not match the schema.

Agents never create a timestamped migration (`prisma migrate dev` with a name) and never flag a modified `0_init` as a rule violation.

## How to verify a change

1. Copy `.env.example` to `.env`, `bun run db:up` (or point `DATABASE_URL` at a scratch PostgreSQL database). Keep `DB_SSL=false` locally.
2. Run every command in the table above, and `bun run check`. All must pass.
3. `bun run prisma:reset` on the scratch database must apply `0_init` and run the seed.
4. For a migration, read the diff of `0_init/migration.sql` and confirm the change is additive.

## Migration change report

Every PR that touches `prisma/` carries a migration change report in its body:

- Models, columns, enums and indexes added or changed, with the reason.
- The diff of `prisma/migrations/0_init/migration.sql`.
- Additive check: why each statement is additive.
- Back-end impact: affected code, and whether the back-end's pinned commit must be bumped.
- Verification output from "How to verify a change".

## Deployment

CI: `.github/workflows/ci.yaml` runs `bun run check` on every PR into `staging` and `main`; nothing runs on a PR into `development` (run `bun run check` locally). Its job `validate` is the required status check of the `staging` and `main` rulesets; do not rename it. Only the human owner applies migrations to any shared database (development, staging, production) with `bun run prisma:deploy`. Agents open a PR with the migration change report and stop. Production promotion is human-only (Gate 3).
