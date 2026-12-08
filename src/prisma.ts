import { PrismaPg } from '@prisma/adapter-pg'

import { env } from '@/env'
import { PrismaClient } from '@/generated/prisma/client'

import type { Prisma } from '@/generated/prisma/client'

// Shared by the seed and scripts/ (one-off scripting)
// The Prisma CLI applies `?schema=` from DATABASE_URL, but adapter-pg ignores it and reads only its `schema` option;
// passing it on keeps migrations and script queries in the same schema
const schema = new URL(env.DATABASE_URL).searchParams.get('schema')

// DB_SSL=true verifies the server certificate (no rejectUnauthorized: false)
// TimeZone=UTC: adapter-pg sends DateTime as UTC wall-clock text without an offset, which PostgreSQL reads in the
// session time zone; on a server with TimeZone=Asia/Jakarta every Timestamptz write would land 7 hours early
const createAdapter = (): PrismaPg =>
	new PrismaPg(
		{
			connectionString: env.DATABASE_URL,
			options: '-c TimeZone=UTC',
			ssl: env.DB_SSL || undefined,
		},
		schema
			? {
					schema,
				}
			: {},
	)

// The adapter is fixed here; callers pass client options only (e.g. the seed's transactionOptions)
type ClientOptions = Pick<Prisma.PrismaClientOptions, 'errorFormat' | 'log' | 'transactionOptions'>

export const createPrismaClient = (options: ClientOptions = {}): PrismaClient =>
	new PrismaClient({
		...options,
		adapter: createAdapter(),
	})
