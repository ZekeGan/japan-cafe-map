'use client'

import { LogOut } from 'lucide-react'
import { useRouter } from 'next/navigation'
import MemberOnly from '@/components/memberOnly'
import { Button, Card, Divider } from '@/components/ui'
import { api } from '@/lib/client/api'
import { useTranslation } from '@/lib/client/i18n'
import { refreshSession } from '@/lib/client/session'
import { toast } from '@/lib/client/toast'

export default function ProfilePage() {
  const router = useRouter()
  const { t } = useTranslation()

  const logout = async () => {
    try {
      await api('auth/logout', 'POST')
      await refreshSession()
      router.push('/login')
    } catch {
      toast(t.error.unavailable)
    }
  }

  return (
    <MemberOnly>
      {user => (
        <Card title={t.profile.title}>
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              {t.profile.usernameLabel}
            </p>
            <p className="text-lg font-semibold">
              {user.name || t.profile.defaultName}
            </p>
          </div>
          <Divider />
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              {t.profile.emailLabel}
            </p>
            <p className="text-lg font-semibold break-all">{user.email}</p>
          </div>
          <Button onClick={logout}>
            <LogOut />
            {t.profile.logout}
          </Button>
        </Card>
      )}
    </MemberOnly>
  )
}
