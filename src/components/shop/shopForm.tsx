'use client'

import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui'
import {
  EMPTY_STATS,
  isBlank,
  NOISE_LEVEL,
  OUTLET_COVERAGE,
  SEAT_CAPACITY,
  SMOKING_AREA,
  type CafeInfo,
  type CafeStats,
} from '@/lib/cafe'
import { api } from '@/lib/client/api'
import { useTranslation } from '@/lib/client/i18n'
import { toast } from '@/lib/client/toast'

type Option<T> = readonly [value: T, label: string]

/** 一排按鈕；再按一次已選的項目會取消選擇 */
function Choices<T extends string | boolean>({
  label,
  options,
  isOn,
  onToggle,
}: {
  label: string
  options: readonly Option<T>[]
  isOn: (value: T) => boolean
  onToggle: (value: T) => void
}) {
  return (
    <fieldset className="p-2">
      <legend className="pb-1 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap *:border-l-0 *:first:rounded-l-md *:first:border-l *:last:rounded-r-md">
        {options.map(([value, text]) => (
          <button
            key={String(value)}
            type="button"
            aria-pressed={isOn(value)}
            onClick={() => onToggle(value)}
            className="h-9 border px-3 text-xs font-bold transition hover:bg-accent focus-visible:z-10 focus-visible:outline-2 aria-pressed:bg-gray-200"
          >
            {text}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export default function ShopForm({
  placeId,
  onReported,
  onCancel,
}: {
  placeId: string
  onReported: (updated: CafeInfo) => Promise<void>
  onCancel: () => void
}) {
  const { t } = useTranslation()
  const s = t.shopInfo
  const f = s.form
  const [values, setValues] = useState<CafeStats>(EMPTY_STATS)
  const [isSending, setIsSending] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (isBlank(values)) {
      toast(s.error.emptyReport)
      return
    }
    setIsSending(true)
    try {
      await onReported(
        await api<CafeInfo>('report', 'POST', { placeId, ...values })
      )
    } catch {
      // 失敗時保留已填寫的內容
      toast(s.error.reportFailed)
      setIsSending(false)
    }
  }

  /** 單選欄位 */
  const single = <K extends Exclude<keyof CafeStats, 'allowCigaretteType'>>(
    key: K,
    options: readonly Option<NonNullable<CafeStats[K]>>[]
  ) => (
    <Choices
      label={f.field[key]}
      options={options}
      isOn={value => values[key] === value}
      onToggle={value =>
        setValues(current => ({
          ...current,
          [key]: current[key] === value ? null : value,
        }))
      }
    />
  )

  const label = <T extends string>(
    keys: readonly T[],
    texts: Record<T, string>
  ) => keys.map(key => [key, texts[key]] as const)

  const heading = (text: string) => (
    <h2 className="mb-1 text-lg font-bold">{text}</h2>
  )

  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-8 rounded-xl border p-4 shadow-sm"
    >
      <section>
        {heading(f.section.facility)}
        {single('hasWifi', [
          [true, t.common.yes],
          [false, t.common.no],
        ])}
        {single('outletCoverage', label(OUTLET_COVERAGE, f.outlet))}
      </section>

      <section>
        {heading(f.section.environment)}
        {single(
          'seatCapacity',
          label(SEAT_CAPACITY, {
            MINIMAL: '1-5',
            LIMITED: '6-15',
            STANDARD: '16-30',
            GENEROUS: '31+',
          })
        )}
        {single('noiseLevel', label(NOISE_LEVEL, s.noise))}
      </section>

      <section>
        {heading(f.section.consumption)}
        {single('isBookingRequired', [
          [true, t.common.yes],
          [false, t.common.no],
        ])}
        {single('timeLimit', [
          [false, f.timeLimit.unlimited],
          [true, f.timeLimit.limited],
        ])}
        {single('minConsumption', [
          [true, f.minConsumption.required],
          [false, f.minConsumption.oneDrink],
        ])}
      </section>

      <section>
        {heading(f.section.smoking)}
        {single('smokingAreaType', label(SMOKING_AREA, f.smokingAreaType))}
        <Choices
          label={f.field.allowCigaretteType}
          options={label(
            ['TRADITIONAL', 'ELECTRONIC', 'VAPE'] as const,
            f.cigaretteType
          )}
          isOn={value => values.allowCigaretteType.includes(value)}
          onToggle={value =>
            setValues(({ allowCigaretteType: types, ...rest }) => ({
              ...rest,
              allowCigaretteType: types.includes(value)
                ? types.filter(type => type !== value)
                : [...types, value],
            }))
          }
        />
      </section>

      <div className="flex flex-col gap-2">
        <Button
          type="submit"
          disabled={isSending}
        >
          {t.common.submit}
        </Button>
        <Button
          variant="outline"
          onClick={onCancel}
        >
          {t.common.cancel}
        </Button>
      </div>
    </form>
  )
}
