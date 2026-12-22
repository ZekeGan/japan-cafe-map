import { jwtVerify, SignJWT } from 'jose'
import { isLegacyId } from '@/lib/rules'

export const AUTH_COOKIE = 'auth-token'
export const SESSION_SECONDS = 60 * 60 * 24

const getSecret = () => {
  const secret = process.env.JWT_SECRET
  return secret ? new TextEncoder().encode(secret) : null
}

export async function createToken(userId: string) {
  const secret = getSecret()
  if (!secret) throw new Error('JWT_SECRET is not set')
  return new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(secret)
}

/** 憑證有效時回傳會員編號，其餘情況一律回傳 null */
export async function verifyToken(token: string | undefined) {
  const secret = getSecret()
  if (!token || !secret) return null
  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ['HS256'],
    })
    return payload.sub && isLegacyId(payload.sub) ? payload.sub : null
  } catch {
    return null
  }
}
