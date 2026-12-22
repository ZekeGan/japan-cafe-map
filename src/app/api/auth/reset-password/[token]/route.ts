import { createHash } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { isStrongPassword } from '@/lib/rules'
import { fail, readBody, route } from '@/lib/server/respond'
import { resetPassword } from '@/lib/server/store'

const schema = z.object({ password: z.string().refine(isStrongPassword) })

export const POST = route(
  async (req: Request, context: { params: Promise<{ token: string }> }) => {
    const input = schema.safeParse(await readBody(req))
    if (!input.success) return fail(400, 'INVALID_INPUT')

    const { token } = await context.params
    const hash = createHash('sha256').update(token).digest('hex')
    const password = await bcrypt.hash(input.data.password, 10)
    return (await resetPassword(hash, password))
      ? Response.json({ ok: true })
      : fail(400, 'LINK_EXPIRED')
  }
)
