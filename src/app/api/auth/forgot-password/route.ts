import { createHash, randomBytes } from 'node:crypto'
import { z } from 'zod'
import { isEmail } from '@/lib/rules'
import { sendResetPasswordEmail } from '@/lib/server/mail'
import { fail, readBody, route } from '@/lib/server/respond'
import { findUserByEmail, savePasswordResetToken } from '@/lib/server/store'

const ONE_HOUR = 60 * 60 * 1000

const schema = z.object({
  email: z.string().refine(isEmail),
  locale: z.enum(['zh', 'en', 'ja']).catch('en'),
})

export const POST = route(async (req: Request) => {
  const input = schema.safeParse(await readBody(req))
  if (!input.success) return fail(400, 'INVALID_INPUT')

  const user = await findUserByEmail(input.data.email)
  if (!user) return fail(404, 'EMAIL_NOT_FOUND')

  // 資料庫只存雜湊值，即使資料外洩也無法還原成可用的連結
  const token = randomBytes(32).toString('hex')
  const hash = createHash('sha256').update(token).digest('hex')
  await savePasswordResetToken(user._id, hash, new Date(Date.now() + ONE_HOUR))
  await sendResetPasswordEmail(user.email, token, input.data.locale)

  return Response.json({ ok: true })
})
