import React, { forwardRef } from 'react'
import { cn } from '../../lib/utils'

export interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: React.ReactNode
  title: string
  description?: string
  action?: React.ReactNode
}

export const EmptyState = forwardRef<HTMLDivElement, EmptyStateProps>(
  ({ className, icon, title, description, action, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'flex flex-col items-center justify-center p-8 sm:p-12 text-center rounded-xl',
          'bg-[#121620] border border-[#1e2638] text-slate-300',
          className
        )}
        {...props}
      >
        {icon && (
          <div className="w-12 h-12 rounded-xl bg-[#18202e] border border-[#26334a] flex items-center justify-center text-slate-400 mb-4 shadow-inner">
            {icon}
          </div>
        )}
        <h4 className="text-base font-semibold text-white tracking-tight mb-1">{title}</h4>
        {description && (
          <p className="text-xs sm:text-sm text-slate-400 max-w-sm leading-relaxed mb-6">
            {description}
          </p>
        )}
        {action && <div className="inline-flex items-center">{action}</div>}
      </div>
    )
  }
)

EmptyState.displayName = 'EmptyState'
