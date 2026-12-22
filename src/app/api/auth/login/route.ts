import bcrypt from 'bcryptjs'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { fail, readBody, route } from '@/lib/server/respond'
import { findUserByEmail } from '@/lib/server/store'
import { AUTH_COOKIE, createToken, SESSION_SECONDS } from '@/lib/server/token'

const schema = z.object({
  email: z.string().min(1).max(254),
  password: z.string().min(1).max(200),
})

export const POST = route(async (req: Request) => {
  const input = schema.safeParse(await readBody(req))
  if (!input.success) return fail(400, 'INVALID_INPUT')

  const user = await findUserByEmail(input.data.email)
  if (!user || !(await bcrypt.compare(input.data.password, user.password))) {
    return fail(401, 'INVALID_CREDENTIALS')
  }

  const response = NextResponse.json({ ok: true })
  response.cookies.set(AUTH_COOKIE, await createToken(user._id.toString()), {
    httpOnly: true, // 網頁程式讀不到，降低被竊取的風險
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_SECONDS,
  })
  return response
})
