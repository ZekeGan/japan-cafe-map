'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import AuthForm from '@/components/auth/authForm'
import { api, ApiError } from '@/lib/client/api'
import { useTranslation } from '@/lib/client/i18n'
import { refreshSession } from '@/lib/client/session'

export default function LoginPage() {
  const router = useRouter()
  const { login } = useTranslation().t.auth

  return (
    <AuthForm
      title={login.title}
      submitLabel={login.submitting}
      fields={[
        { name: 'email', label: login.email },
        {
          name: 'password',
          label: login.password,
          anyValue: true,
          aside: (
            <Link
              href="/forgot-password"
              className="text-xs underline-offset-4 hover:underline"
            >
              {login.forgotPassword}
            </Link>
          ),
        },
      ]}
      onSubmit={async ({ email, password }) => {
        try {
          await api('auth/login', 'POST', { email, password })
        } catch (error) {
          const wrong =
            error instanceof ApiError && error.code === 'INVALID_CREDENTIALS'
          return { message: wrong ? login.error.invalid : login.error.system }
        }
        await refreshSession()
        router.push('/map')
      }}
    >
      <p className="text-center text-sm text-muted-foreground">
        {login.noAccount}{' '}
        <Link
          href="/register"
          className="underline underline-offset-4"
        >
          {login.registerNow}
        </Link>
      </p>
    </AuthForm>
  )
}
