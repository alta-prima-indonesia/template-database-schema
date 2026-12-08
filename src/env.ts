import { existsSync } from 'node:fs'
import { env as bunEnv } from 'bun'
import {
	check as vCheck,
	forward as vForward,
	object as vObject,
	optional as vOptional,
	picklist as vPicklist,
	pipe as vPipe,
	safeParse as vSafeParse,
	string as vString,
	transform as vTransform,
	url as vUrl,
} from 'valibot'

import type { InferInput } from 'valibot'

// Every query parameter pg reads into its TLS config (pg-connection-string, pg's `ssl=no-verify`). Any of them in
// DATABASE_URL replaces the `ssl` option from DB_SSL: `ssl=0` turns TLS off, `ssl=no-verify` skips the certificate check
const PG_TLS_PARAMS = [
	'ssl',
	'sslcert',
	'sslkey',
	'sslmode',
	'sslrootcert',
]

// Validated env: parsed once on first import (bunfig.toml preload runs it first); the process exits on invalid config

export const EnvSchema = vPipe(
	vObject({
		// Parsed again by src/prisma.ts (schema) and the TLS parameter check below
		DATABASE_URL: vPipe(vString(), vUrl('DATABASE_URL must be a connection URL')),
		DB_SSL: vPipe(
			vPicklist([
				'true',
				'false',
			]),
			vTransform((val) => val === 'true'),
		),
		NODE_ENV: vOptional(
			vPicklist([
				'development',
				'production',
				'test',
			]),
			'development',
		),
	}),
	// DB_SSL is the only TLS switch: pg merges TLS parameters from the connection string over the `ssl` option (src/prisma.ts)
	vForward(
		vCheck(
			(value) => !PG_TLS_PARAMS.some((param) => new URL(value.DATABASE_URL).searchParams.has(param)),
			`Remove ${PG_TLS_PARAMS.join(', ')} from DATABASE_URL; set DB_SSL instead`,
		),
		[
			'DATABASE_URL',
		],
	),
	// Production database traffic is encrypted and the server certificate verified
	vForward(
		vCheck((value) => value.NODE_ENV !== 'production' || value.DB_SSL, 'DB_SSL must be true in production'),
		[
			'DB_SSL',
		],
	),
)

// Package bins run through `bun run` (prisma, tsc, biome) get this preload but skip Bun's .env auto-load; load natively
// (no dotenv). Skipped when absent (CI injects env). Shell values win over the file
if (existsSync('.env')) {
	process.loadEnvFile()
}

const parseEnv = () => {
	const result = vSafeParse(EnvSchema, bunEnv)

	if (result.success) {
		return result.output
	}

	console.error('❌ Invalid environment variables:')
	console.error(
		JSON.stringify(
			result.issues.map((issue) => ({
				errors: [
					issue.message,
				],
				name: issue.path?.map((item) => item.key) ?? [],
			})),
			null,
			2,
		),
	)

	return process.exit(1)
}

export const env = parseEnv()

// Raw Bun.env stays string-only (Prisma CLI); code imports `env` above.
// Augment via module, not `declare global { namespace Bun }` (shadows @types/bun global alias -> Response/Headers become {})
declare module 'bun' {
	interface Env extends RawEnv {}
}

// Mapped over schema input; preserves optional keys (NODE_ENV)
type RawEnv = { [K in keyof InferInput<typeof EnvSchema>]: string }
