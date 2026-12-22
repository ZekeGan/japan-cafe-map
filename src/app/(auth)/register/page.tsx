'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import AuthForm from '@/components/auth/authForm'
import { buttonClass, Divider } from '@/components/ui'
import { api, ApiError } from '@/lib/client/api'
import { useTranslation } from '@/lib/client/i18n'
import { toast } from '@/lib/client/toast'

export default function RegisterPage() {
  const router = useRouter()
  const { register } = useTranslation().t.auth

  return (
    <AuthForm
      title={register.title}
      submitLabel={register.checking}
      fields={[
        { name: 'email', label: register.email },
        { name: 'password', label: register.password },
        { name: 'confirmPassword', label: register.confirmPassword },
      ]}
      onSubmit={async ({ email, password }) => {
        try {
          await api('auth/register', 'POST', { email, password })
        } catch (error) {
          return error instanceof ApiError && error.code === 'EMAIL_EXISTS'
            ? { errors: { email: register.error.emailExists } }
            : { message: register.error.system }
        }
        toast(register.success)
        router.push('/login')
      }}
    >
      <Divider />
      <Link
        href="/login"
        className={buttonClass({ variant: 'outline' })}
      >
        {register.backToLogin}
      </Link>
    </AuthForm>
  )
}
