'use client'

import Link from 'next/link'
import AuthForm from '@/components/auth/authForm'
import { buttonClass, Divider } from '@/components/ui'
import { api } from '@/lib/client/api'
import { useTranslation } from '@/lib/client/i18n'

export default function ForgotPasswordPage() {
  const { locale, t } = useTranslation()
  const text = t.auth.forgotPassword

  return (
    <AuthForm
      title={text.title}
      fields={[{ name: 'email', label: t.auth.login.email }]}
      onSubmit={async ({ email }) => {
        try {
          await api('auth/forgot-password', 'POST', { email, locale })
          return { message: text.successMessage }
        } catch {
          return { message: text.errorMessage }
        }
      }}
    >
      <Divider />
      <Link
        href="/login"
        className={buttonClass({ variant: 'outline' })}
      >
        {t.auth.register.backToLogin}
      </Link>
    </AuthForm>
  )
}
