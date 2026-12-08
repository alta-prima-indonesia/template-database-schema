import { defineConfig, env } from 'prisma/config'

// .env is loaded by src/env.ts (bunfig.toml preload), which runs before every `bun run` entrypoint, the Prisma CLI included
export default defineConfig({
	datasource: {
		url: env('DATABASE_URL'),
	},
	migrations: {
		path: 'prisma/migrations',
		seed: 'bun run src/seed/index.ts',
	},
	// Folder, not file: multi-file schema (schema.prisma + schema/*.prisma)
	schema: 'prisma',
})
