import type { ComponentProps, ReactNode } from 'react'
import { LoaderCircle } from 'lucide-react'

// 全站共用的基礎元件。樣式只在這裡定義一次。

const FOCUS =
  'outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

const VARIANTS = {
  primary: 'bg-primary text-primary-foreground hover:bg-primary/90',
  outline: 'border bg-background shadow-xs hover:bg-accent',
  ghost: 'hover:bg-accent',
}

const SIZES = {
  md: 'h-9 px-4 rounded-md',
  lg: 'h-10 px-6 rounded-md',
  pill: 'h-9 px-4 rounded-full',
  icon: 'size-10 rounded-md',
  round: 'size-12 rounded-full bg-background',
}

type ButtonStyle = {
  variant?: keyof typeof VARIANTS
  size?: keyof typeof SIZES
}

/** 按鈕外觀；連結也可以使用，看起來就會像按鈕 */
export const buttonClass = (
  { variant = 'primary', size = 'md' }: ButtonStyle = {},
  extra = ''
) =>
  `inline-flex shrink-0 items-center justify-center gap-2 text-sm font-medium whitespace-nowrap transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 ${FOCUS} ${SIZES[size]} ${VARIANTS[variant]} ${extra}`

export const Button = ({
  variant,
  size,
  className,
  type = 'button',
  ...props
}: ComponentProps<'button'> & ButtonStyle) => (
  <button
    type={type}
    className={buttonClass({ variant, size }, className)}
    {...props}
  />
)

export const Badge = ({
  tone = 'dark',
  children,
}: {
  tone?: 'dark' | 'light' | 'outline'
  children: ReactNode
}) => (
  <span
    className={`inline-flex w-fit shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${
      tone === 'dark'
        ? 'border-transparent bg-primary text-primary-foreground'
        : tone === 'light'
          ? 'border-transparent bg-secondary'
          : ''
    }`}
  >
    {children}
  </span>
)

export const Skeleton = ({ className }: { className: string }) => (
  <div className={`w-full animate-pulse rounded-md bg-accent ${className}`} />
)

export const Divider = () => <div className="h-px w-full bg-border" />

export const Loading = ({ label }: { label: string }) => (
  <div
    role="status"
    className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-white/50"
  >
    <LoaderCircle className="size-10 animate-spin" />
    <p className="animate-pulse text-gray-500">{label}</p>
  </div>
)

export const Card = ({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) => (
  <div className="flex flex-col gap-6 rounded-xl border bg-background p-6 shadow-lg">
    <h1 className="text-2xl leading-none font-bold">{title}</h1>
    {children}
  </div>
)

export const Field = ({
  label,
  error,
  aside,
  ...props
}: ComponentProps<'input'> & {
  label: string
  error?: string
  aside?: ReactNode
}) => (
  <div className="flex flex-col gap-2">
    <div className="flex items-center justify-between">
      <label
        htmlFor={props.name}
        className="text-sm leading-none font-medium"
      >
        {label}
      </label>
      {aside}
    </div>
    <input
      id={props.name}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${props.name}-error` : undefined}
      className={`h-9 w-full min-w-0 rounded-md border px-3 py-1 text-base shadow-xs transition-[color,box-shadow] placeholder:text-muted-foreground disabled:opacity-50 aria-invalid:border-destructive md:text-sm ${FOCUS}`}
      {...props}
    />
    {error && (
      <p
        id={`${props.name}-error`}
        className="text-xs text-destructive"
      >
        {error}
      </p>
    )}
  </div>
)
