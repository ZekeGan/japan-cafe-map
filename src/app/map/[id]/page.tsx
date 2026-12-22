import { notFound } from 'next/navigation'
import DetailLayout from '@/components/detailLayout'
import LegacyRedirect from '@/components/shop/legacyRedirect'
import ShopPanel from '@/components/shop/shopPanel'
import { isLegacyId, isPlaceId } from '@/lib/rules'

// 頁面本身不查資料庫：第一次有人開啟後即存成靜態頁，之後直接送出
export const generateStaticParams = () => []

export default async function ShopPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  if (isLegacyId(id)) return <LegacyRedirect id={id} />
  if (!isPlaceId(id)) notFound()

  return (
    <DetailLayout>
      <div className="pt-4">
        <ShopPanel placeId={id} />
      </div>
    </DetailLayout>
  )
}
