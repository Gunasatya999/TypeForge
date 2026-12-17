import React, { forwardRef } from 'react'
import { cn } from '../../lib/utils'

/* --- Spinner --- */
export interface SpinnerProps extends React.SVGAttributes<SVGSVGElement> {
  size?: 'sm' | 'md' | 'lg'
}

const spinnerSizes = {
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-8 h-8',
}

export const Spinner = forwardRef<SVGSVGElement, SpinnerProps>(
  ({ className, size = 'md', ...props }, ref) => {
    return (
      <svg
        ref={ref}
        className={cn('animate-spin text-amber-400', spinnerSizes[size], className)}
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        aria-hidden="true"
        {...props}
      >
        <circle
          className="opacity-20"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="3"
        />
        <path
          className="opacity-90"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        />
      </svg>
    )
  }
)
Spinner.displayName = 'Spinner'

/* --- Skeleton --- */
export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'rectangular' | 'circular' | 'text'
}

export const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(
  ({ className, variant = 'rectangular', ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'animate-pulse bg-[#161c28] border border-[#20293d]/50',
          variant === 'circular' && 'rounded-full',
          variant === 'text' && 'h-4 rounded-md w-full',
          variant === 'rectangular' && 'rounded-lg',
          className
        )}
        {...props}
      />
    )
  }
)
Skeleton.displayName = 'Skeleton'

/* --- LoadingState Box --- */
export interface LoadingStateProps extends React.HTMLAttributes<HTMLDivElement> {
  message?: string
  description?: string
}

export const LoadingState = forwardRef<HTMLDivElement, LoadingStateProps>(
  ({ className, message = 'Loading...', description, ...props }, ref) => {
    return (
      <div
        ref={ref}
        role="status"
        aria-live="polite"
        className={cn(
          'flex flex-col items-center justify-center py-12 px-4 text-center rounded-xl bg-[#0f131c]/50 border border-[#1e2638]/50',
          className
        )}
        {...props}
      >
        <Spinner size="lg" className="mb-3" />
        <p className="text-sm font-medium text-slate-200">{message}</p>
        {description && <p className="text-xs text-slate-400 mt-1 max-w-xs">{description}</p>}
        <span className="sr-only">{message}</span>
      </div>
    )
  }
)
LoadingState.displayName = 'LoadingState'
