'use client'

import { useParams, useRouter } from 'next/navigation'
import AuthForm from '@/components/auth/authForm'
import { api, ApiError } from '@/lib/client/api'
import { useTranslation } from '@/lib/client/i18n'
import { toast } from '@/lib/client/toast'

export default function ResetPasswordPage() {
  const { token } = useParams<{ token: string }>()
  const router = useRouter()
  const { t } = useTranslation()
  const text = t.auth.resetPassword

  return (
    <AuthForm
      title={text.title}
      fields={[
        { name: 'password', label: text.passwordPlaceholder },
        { name: 'confirmPassword', label: text.confirmPasswordPlaceholder },
      ]}
      onSubmit={async ({ password }) => {
        try {
          await api(`auth/reset-password/${token}`, 'POST', { password })
        } catch (error) {
          const expired =
            error instanceof ApiError && error.code === 'LINK_EXPIRED'
          return { message: expired ? text.error : t.error.unavailable }
        }
        toast(text.success)
        router.push('/login')
      }}
    />
  )
}
