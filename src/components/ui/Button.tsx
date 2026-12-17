import React, { forwardRef } from 'react'
import { cn } from '../../lib/utils'

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon'

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  isLoading?: boolean
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-amber-500 text-neutral-950 font-semibold hover:bg-amber-400 active:bg-amber-600 focus-visible:ring-amber-400 shadow-sm shadow-amber-500/10',
  secondary:
    'bg-[#181e2b] text-slate-200 font-medium hover:bg-[#202738] active:bg-[#151a24] border border-[#263147] focus-visible:ring-sky-400',
  outline:
    'bg-transparent text-slate-300 font-medium hover:bg-[#161b26] hover:text-white border border-[#232b3e] hover:border-[#333e59] focus-visible:ring-sky-400',
  ghost:
    'bg-transparent text-slate-400 font-medium hover:text-slate-200 hover:bg-[#161b26] active:bg-[#1c2230] focus-visible:ring-sky-400',
  danger:
    'bg-rose-500/10 text-rose-400 font-medium hover:bg-rose-500/20 active:bg-rose-500/30 border border-rose-500/30 focus-visible:ring-rose-400',
}

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'text-xs px-2.5 py-1.5 rounded-md gap-1.5 min-h-[30px]',
  md: 'text-sm px-4 py-2 rounded-lg gap-2 min-h-[38px]',
  lg: 'text-base px-5 py-2.5 rounded-lg gap-2.5 min-h-[44px]',
  icon: 'p-2 rounded-lg w-9 h-9 min-h-[36px] flex items-center justify-center',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'secondary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      disabled,
      children,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || isLoading

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={isLoading}
        className={cn(
          'inline-flex items-center justify-center select-none font-medium',
          'transition-colors duration-150 ease-out cursor-pointer',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0e14]',
          'disabled:opacity-45 disabled:cursor-not-allowed disabled:pointer-events-none',
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        {...props}
      >
        {isLoading ? (
          <svg
            className="animate-spin -ml-0.5 mr-2 h-4 w-4 text-current"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="3"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        ) : leftIcon ? (
          <span className="inline-flex shrink-0 items-center justify-center">{leftIcon}</span>
        ) : null}

        <span>{children}</span>

        {!isLoading && rightIcon ? (
          <span className="inline-flex shrink-0 items-center justify-center">{rightIcon}</span>
        ) : null}
      </button>
    )
  }
)

Button.displayName = 'Button'
