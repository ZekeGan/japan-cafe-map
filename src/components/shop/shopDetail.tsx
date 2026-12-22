'use client'

import {
  Armchair,
  Calendar,
  CalendarOff,
  Cigarette,
  CigaretteOff,
  CircleDollarSign,
  Clock,
  Coffee,
  Infinity,
  Plug,
  Unplug,
  Wifi,
  WifiOff,
  type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Badge } from '@/components/ui'
import type { CafeInfo } from '@/lib/cafe'
import { useTranslation } from '@/lib/client/i18n'

const Feature = ({
  icon: Icon,
  empty,
  wide,
  children,
}: {
  icon?: LucideIcon
  empty: boolean
  wide?: boolean
  children: ReactNode
}) => (
  <div
    className={`flex items-center gap-4 rounded-4xl bg-muted/50 p-4 text-sm ${wide ? 'col-span-2' : ''} ${empty ? 'text-gray-400 opacity-50' : ''}`}
  >
    {Icon && <Icon className="shrink-0" />}
    <div className="flex-1">{children}</div>
  </div>
)

const NOISE_HEIGHT = { SILENT: 5, QUIET: 10, MODERATE: 20, VIBRANT: 30 }

/** 噪音示意圖：40 根高低不一的直條，等級越高起伏越大 */
const NoiseBars = ({ level }: { level: CafeInfo['noiseLevel'] }) => (
  <div
    aria-hidden
    className="flex h-10 items-end justify-between"
  >
    {Array.from({ length: 40 }, (_, index) => {
      const wave = Math.abs(Math.sin(index * 12.9898) * 43758.5453) % 1
      return (
        <div
          key={index}
          className={`w-1 rounded-full ${level ? 'bg-black' : 'bg-gray-300'}`}
          style={{
            height: Math.floor(wave * (level ? NOISE_HEIGHT[level] : 0)) + 5,
          }}
        />
      )
    })}
  </div>
)

export default function ShopDetail({ info }: { info: CafeInfo }) {
  const { t } = useTranslation()
  const s = t.shopInfo

  /** 是／否／不知道 三種情況各自的文字 */
  const say = (value: boolean | null, yes: string, no: string) =>
    value === null ? t.common.noData : value ? yes : no

  const hasOutlet = info.outletCoverage && info.outletCoverage !== 'NONE'
  const canSmoke = info.smokingAreaType && info.smokingAreaType !== 'NONE'

  return (
    <>
      {info.reportCount > 0 && (
        <Badge tone="outline">
          {s.report.report_count.replace('{count}', String(info.reportCount))}
        </Badge>
      )}

      <div className="grid grid-cols-2 gap-2 py-4">
        <Feature
          icon={info.hasWifi ? Wifi : WifiOff}
          empty={info.hasWifi === null}
        >
          {say(info.hasWifi, s.wifi.available, s.wifi.unavailable)}
        </Feature>

        <Feature
          icon={hasOutlet ? Plug : Unplug}
          empty={!info.outletCoverage}
        >
          {info.outletCoverage
            ? s.outlet[info.outletCoverage]
            : t.common.noData}
        </Feature>

        <Feature
          icon={Armchair}
          empty={!info.seatCapacity}
        >
          {info.seatCapacity ? s.seat[info.seatCapacity] : t.common.noData}
        </Feature>

        <Feature
          icon={info.isBookingRequired ? Calendar : CalendarOff}
          empty={info.isBookingRequired === null}
        >
          {say(
            info.isBookingRequired,
            s.booking.required,
            s.booking.notRequired
          )}
        </Feature>

        <Feature
          empty={!info.noiseLevel}
          wide
        >
          <div className="mb-4 flex items-center justify-between font-medium">
            {s.noise.label}
            {info.noiseLevel && <Badge>{s.noise[info.noiseLevel]}</Badge>}
          </div>
          <NoiseBars level={info.noiseLevel} />
        </Feature>

        <Feature
          icon={info.minConsumption ? CircleDollarSign : Coffee}
          empty={info.minConsumption === null}
        >
          {say(
            info.minConsumption,
            s.minConsumption.required,
            s.minConsumption.oneDrink
          )}
        </Feature>

        <Feature
          icon={info.timeLimit ? Clock : Infinity}
          empty={info.timeLimit === null}
        >
          {say(info.timeLimit, s.timeLimit.limited, s.timeLimit.unlimited)}
        </Feature>

        <Feature
          icon={canSmoke ? Cigarette : CigaretteOff}
          empty={!info.smokingAreaType}
          wide
        >
          <div className="flex items-center justify-between">
            {info.smokingAreaType
              ? s.smoking[info.smokingAreaType]
              : t.common.noData}
            {canSmoke && (
              <div className="flex flex-wrap justify-end gap-1">
                {info.allowCigaretteType.map(type => (
                  <Badge key={type}>{s.cigaretteType[type]}</Badge>
                ))}
              </div>
            )}
          </div>
        </Feature>
      </div>
    </>
  )
}
