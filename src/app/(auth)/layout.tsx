import type { ReactNode } from 'react'
import DetailLayout from '@/components/detailLayout'

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <DetailLayout>
      <div className="flex flex-1 flex-col justify-center p-4">{children}</div>
    </DetailLayout>
  )
}
