import { translations, type Locale } from '@/lib/i18n'

/** 透過 Resend 寄出密碼重設信；寄送失敗時拋出錯誤 */
export async function sendResetPasswordEmail(
  email: string,
  token: string,
  locale: Locale
) {
  const link = `${process.env.NEXT_PUBLIC_APP_URL}/reset-password/${token}`
  const t = translations[locale].mail.resetPassword

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      // 驗證自己的網域前，只能寄到註冊 Resend 的信箱
      from: 'onboarding@resend.dev',
      to: email,
      subject: t.subject,
      html: `<p>${t.body}<a href="${link}">${link}</a></p>`,
    }),
  })

  if (!response.ok) {
    throw new Error(`Password reset email failed (${response.status})`)
  }
}
