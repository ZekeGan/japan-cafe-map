'use client'

import Link from 'next/link'
import { Heart, House, LogIn, User, type LucideIcon } from 'lucide-react'
import { useTranslation } from '@/lib/client/i18n'
import { useSession } from '@/lib/client/session'

const Item = ({
  href,
  label,
  icon: Icon,
}: {
  href: string
  label: string
  icon: LucideIcon
}) => (
  <Link
    href={href}
    className="flex flex-col items-center gap-1 transition active:scale-95"
  >
    <Icon className="w-5" />
    <div className="text-xs font-bold">{label}</div>
  </Link>
)

export default function Footer() {
  const { common } = useTranslation().t
  const { user } = useSession()

  return (
    <nav className="grid h-13 grid-cols-3 bg-white py-1 shadow-sm">
      <Item
        href="/map"
        label={common.map}
        icon={House}
      />
      {user ? (
        <>
          <Item
            href="/favorite"
            label={common.favorite}
            icon={Heart}
          />
          <Item
            href="/profile"
            label={common.profile}
            icon={User}
          />
        </>
      ) : (
        <>
          <div />
          <Item
            href="/login"
            label={common.login}
            icon={LogIn}
          />
        </>
      )}
    </nav>
  )
}
