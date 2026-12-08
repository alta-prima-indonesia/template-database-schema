import { password } from 'bun'

import { Prisma } from '@/generated/prisma/client'
import { createPrismaClient } from '@/prisma'
import { loadSeedData } from '@/seed/seed-data'

import type { SeedUser } from '@/seed/seed-data'

const prismaClient = createPrismaClient({
	transactionOptions: {
		isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
		maxWait: 1000 * 60,
		timeout: 1000 * 60 * 10,
	},
})

// user.init signs in with the seeded password; user.common must change it on first sign-in
const toCreateInput = async (user: SeedUser, isPasswordChangeRequired: boolean) =>
	({
		credential: {
			create: {
				isPasswordChangeRequired,
				passwordHash: await password.hash(user.password),
			},
		},
		email: user.email,
		name: user.name,
	}) satisfies Prisma.UserCreateInput

const main = async (): Promise<void> => {
	try {
		const seed = await loadSeedData()
		const users = [
			await toCreateInput(seed.user.init, false),
			...(await Promise.all(seed.user.common.map((user) => toCreateInput(user, true)))),
		]

		await prismaClient.$transaction(async (tx) => {
			// Keyed by the unique email; existing users (and their credentials) stay untouched
			for (const user of users) {
				await tx.user.upsert({
					create: user,
					update: {},
					where: {
						email: user.email,
					},
				})
			}
		})
		console.info('Seed completed successfully 🌱')
	} catch (error) {
		console.error('Seed failed ❌', error)
		process.exit(1)
	} finally {
		await prismaClient.$disconnect()
	}
}

void main()
