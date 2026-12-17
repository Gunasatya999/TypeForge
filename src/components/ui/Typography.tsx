import React, { forwardRef } from 'react'
import { cn } from '../../lib/utils'

/* --- Heading --- */
export type HeadingLevel = 'h1' | 'h2' | 'h3' | 'h4'

export interface HeadingProps extends React.HTMLAttributes<HTMLHeadingElement> {
  as?: HeadingLevel
}

const headingStyles: Record<HeadingLevel, string> = {
  h1: 'text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight',
  h2: 'text-2xl sm:text-3xl font-bold tracking-tight text-white leading-snug',
  h3: 'text-xl sm:text-2xl font-semibold tracking-tight text-white leading-normal',
  h4: 'text-base sm:text-lg font-semibold tracking-normal text-slate-100',
}

export const Heading = forwardRef<HTMLHeadingElement, HeadingProps>(
  ({ as: Component = 'h2', className, children, ...props }, ref) => {
    return (
      <Component
        ref={ref}
        className={cn(headingStyles[Component], className)}
        {...props}
      >
        {children}
      </Component>
    )
  }
)
Heading.displayName = 'Heading'

/* --- Text --- */
export type TextVariant = 'lead' | 'body' | 'muted' | 'small'

export interface TextProps extends React.HTMLAttributes<HTMLParagraphElement> {
  variant?: TextVariant
  as?: 'p' | 'span' | 'div'
}

const textStyles: Record<TextVariant, string> = {
  lead: 'text-lg sm:text-xl text-slate-300 leading-relaxed font-normal',
  body: 'text-sm sm:text-base text-slate-300 leading-relaxed',
  muted: 'text-xs sm:text-sm text-slate-400 leading-relaxed',
  small: 'text-xs text-slate-400',
}

export const Text = forwardRef<HTMLParagraphElement, TextProps>(
  ({ as: Component = 'p', variant = 'body', className, children, ...props }, ref) => {
    return (
      <Component
        ref={ref}
        className={cn(textStyles[variant], className)}
        {...props}
      >
        {children}
      </Component>
    )
  }
)
Text.displayName = 'Text'

/* --- Kbd (Keycap Element for Typing UX) --- */
export interface KbdProps extends React.HTMLAttributes<HTMLElement> {}

export const Kbd = forwardRef<HTMLElement, KbdProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <kbd
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center font-mono font-medium select-none',
          'px-2 py-0.5 text-[11px] rounded-[5px]',
          'bg-[#181f2c] text-slate-300 border border-[#2a364d]',
          'shadow-[0_1px_0_1px_rgba(0,0,0,0.4)]',
          className
        )}
        {...props}
      >
        {children}
      </kbd>
    )
  }
)
Kbd.displayName = 'Kbd'

/* --- Code (Inline Monospace Snippet) --- */
export interface CodeProps extends React.HTMLAttributes<HTMLElement> {}

export const Code = forwardRef<HTMLElement, CodeProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <code
        ref={ref}
        className={cn(
          'font-mono text-xs px-1.5 py-0.5 rounded bg-[#161c28] text-amber-300 border border-[#242f44]',
          className
        )}
        {...props}
      >
        {children}
      </code>
    )
  }
)
Code.displayName = 'Code'
