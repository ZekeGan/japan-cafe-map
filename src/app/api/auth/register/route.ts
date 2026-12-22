import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { isEmail, isStrongPassword } from '@/lib/rules'
import { fail, readBody, route } from '@/lib/server/respond'
import { createUser } from '@/lib/server/store'

const schema = z.object({
  email: z.string().refine(isEmail),
  password: z.string().refine(isStrongPassword),
})

export const POST = route(async (req: Request) => {
  const input = schema.safeParse(await readBody(req))
  if (!input.success) return fail(400, 'INVALID_INPUT')

  const { email, password } = input.data
  const created = await createUser(email, await bcrypt.hash(password, 10))
  return created
    ? Response.json({ ok: true }, { status: 201 })
    : fail(409, 'EMAIL_EXISTS')
})
