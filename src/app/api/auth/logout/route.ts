import { NextResponse } from 'next/server'
import { route } from '@/lib/server/respond'
import { AUTH_COOKIE } from '@/lib/server/token'

export const POST = route(async () => {
  const response = NextResponse.json({ ok: true })
  response.cookies.delete(AUTH_COOKIE)
  return response
})
