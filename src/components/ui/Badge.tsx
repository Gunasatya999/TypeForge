import React, { forwardRef } from 'react'
import { cn } from '../../lib/utils'

export type BadgeVariant = 'default' | 'forge' | 'cyan' | 'success' | 'warning' | 'danger' | 'outline'
export type BadgeSize = 'sm' | 'md'

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
  size?: BadgeSize
  dot?: boolean
  dotClassName?: string
}

const variantStyles: Record<BadgeVariant, string> = {
  default: 'bg-[#181f2c] text-slate-300 border-[#263248]',
  forge: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
  cyan: 'bg-sky-500/10 text-sky-400 border-sky-500/25',
  success: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
  warning: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
  danger: 'bg-rose-500/10 text-rose-400 border-rose-500/25',
  outline: 'bg-transparent text-slate-400 border-[#222b3e]',
}

const sizeStyles: Record<BadgeSize, string> = {
  sm: 'text-[11px] px-2 py-0.5 gap-1.5 font-medium',
  md: 'text-xs px-2.5 py-1 gap-1.5 font-medium',
}

const dotColors: Record<BadgeVariant, string> = {
  default: 'bg-slate-400',
  forge: 'bg-amber-400',
  cyan: 'bg-sky-400',
  success: 'bg-emerald-400',
  warning: 'bg-amber-400',
  danger: 'bg-rose-400',
  outline: 'bg-slate-400',
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  (
    {
      className,
      variant = 'default',
      size = 'md',
      dot = false,
      dotClassName,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <span
        ref={ref}
        className={cn(
          'inline-flex items-center rounded-full border leading-none tracking-tight select-none',
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        {...props}
      >
        {dot && (
          <span
            className={cn('w-1.5 h-1.5 rounded-full shrink-0', dotColors[variant], dotClassName)}
            aria-hidden="true"
          />
        )}
        {children}
      </span>
    )
  }
)

Badge.displayName = 'Badge'
