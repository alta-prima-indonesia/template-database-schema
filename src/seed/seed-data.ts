import { file } from 'bun'
import {
	array as vArray,
	email as vEmail,
	maxLength as vMaxLength,
	minLength as vMinLength,
	object as vObject,
	parse as vParse,
	pipe as vPipe,
	string as vString,
	toLowerCase as vToLowerCase,
	trim as vTrim,
} from 'valibot'

import type { InferOutput } from 'valibot'

// Real seed data (plaintext passwords) is gitignored and read at run time, so typecheck never depends on it
const SEED_FILE = `${import.meta.dir}/seed.json`

// Matches the back-end's login schema (trim + lowercase): User.email is stored lowercase. Lengths follow prisma/schema/user.prisma
const SeedUserSchema = vObject({
	email: vPipe(vString(), vTrim(), vToLowerCase(), vEmail(), vMaxLength(255)),
	name: vPipe(vString(), vTrim(), vMinLength(1), vMaxLength(100)),
	password: vPipe(vString(), vMinLength(8)),
})

export const SeedDataSchema = vObject({
	user: vObject({
		common: vArray(SeedUserSchema),
		init: SeedUserSchema,
	}),
})

export type SeedData = InferOutput<typeof SeedDataSchema>

export type SeedUser = SeedData['user']['init']

export const loadSeedData = async (): Promise<SeedData> => {
	const seedFile = file(SEED_FILE)

	if (!(await seedFile.exists())) {
		throw new Error(`${SEED_FILE} not found: copy src/seed/seed.example.json to src/seed/seed.json and fill it`)
	}

	return vParse(SeedDataSchema, await seedFile.json())
}
