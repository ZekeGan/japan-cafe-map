import { NextResponse, type NextRequest } from 'next/server'
import { AUTH_COOKIE, verifyToken } from '@/lib/server/token'

/** 進入會員頁面前先檢查登入；資料權限仍由各 API 自行驗證 */
export async function proxy(request: NextRequest) {
  const userId = await verifyToken(request.cookies.get(AUTH_COOKIE)?.value)
  return userId
    ? NextResponse.next()
    : NextResponse.redirect(new URL('/login', request.url))
}

export const config = {
  matcher: ['/profile/:path*', '/favorite/:path*'],
}
