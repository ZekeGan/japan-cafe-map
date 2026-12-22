'use client'

import { useState, type FormEvent, type ReactNode } from 'react'
import { Button, Card, Field } from '@/components/ui'
import { useTranslation } from '@/lib/client/i18n'
import type { Translation } from '@/lib/i18n'
import { isEmail, isStrongPassword } from '@/lib/rules'

type FieldName = 'email' | 'password' | 'confirmPassword'
export type AuthValues = Record<FieldName, string>
type Errors = Partial<Record<FieldName, string>>

type Props = {
  title: string
  submitLabel?: string
  fields: {
    name: FieldName
    label: string
    /** 登入時只檢查有沒有填，不檢查密碼規則 */
    anyValue?: boolean
    aside?: ReactNode
  }[]
  /** 回傳要顯示在表單上的訊息，或某個欄位的錯誤 */
  onSubmit: (
    values: AuthValues
  ) => Promise<{ message?: string; errors?: Errors } | void>
  children?: ReactNode
}

function findError(
  name: FieldName,
  values: AuthValues,
  t: Translation['auth']['validation']
) {
  const value = values[name]
  if (!value) return t.required
  if (name === 'email' && !isEmail(value)) return t.email
  if (name === 'password' && !isStrongPassword(value)) return t.password
  if (name === 'confirmPassword' && value !== values.password) return t.mismatch
}

const PasswordRule = () => {
  const { passwordRule } = useTranslation().t.auth
  return (
    <div className="rounded-md bg-muted/50 p-3 text-xs">
      <p className="mb-1 font-medium">{passwordRule.title}</p>
      <ul className="list-inside list-disc text-muted-foreground">
        <li>{passwordRule.length}</li>
        <li>{passwordRule.complexity}</li>
      </ul>
    </div>
  )
}

/** 登入、註冊、忘記密碼、重設密碼共用的表單 */
export default function AuthForm({
  title,
  submitLabel,
  fields,
  onSubmit,
  children,
}: Props) {
  const { t } = useTranslation()
  const [errors, setErrors] = useState<Errors>({})
  const [message, setMessage] = useState('')
  const [isSending, setIsSending] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const read = (name: FieldName) => String(form.get(name) ?? '')
    const values: AuthValues = {
      email: read('email').trim(),
      password: read('password'),
      confirmPassword: read('confirmPassword'),
    }

    const found: Errors = {}
    for (const { name, anyValue } of fields) {
      const error =
        anyValue && values[name]
          ? undefined
          : findError(name, values, t.auth.validation)
      if (error) found[name] = error
    }
    setErrors(found)
    setMessage('')
    if (Object.keys(found).length > 0) return

    setIsSending(true)
    const result = await onSubmit(values)
    setIsSending(false)
    if (result?.errors) setErrors(result.errors)
    if (result?.message) setMessage(result.message)
  }

  return (
    <Card title={title}>
      <form
        noValidate
        onSubmit={submit}
        className="flex flex-col gap-4"
      >
        {message && (
          <p
            role="alert"
            className="rounded-md bg-muted p-3 text-sm font-medium"
          >
            {message}
          </p>
        )}
        {fields.map(({ name, label, anyValue, aside }) => (
          <div
            key={name}
            className="flex flex-col gap-4"
          >
            <Field
              name={name}
              label={label}
              aside={aside}
              error={errors[name]}
              disabled={isSending}
              type={name === 'email' ? 'email' : 'password'}
              placeholder={name === 'email' ? 'name@example.com' : undefined}
              autoComplete={
                name === 'email'
                  ? 'email'
                  : anyValue
                    ? 'current-password'
                    : 'new-password'
              }
            />
            {name === 'password' && !anyValue && <PasswordRule />}
          </div>
        ))}
        <Button
          type="submit"
          disabled={isSending}
        >
          {isSending && submitLabel ? submitLabel : t.common.submit}
        </Button>
      </form>
      {children}
    </Card>
  )
}
