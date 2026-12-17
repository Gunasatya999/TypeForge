import React, { useState } from 'react'
import { User } from 'lucide-react'

export interface AvatarProps {
  src?: string | null
  name?: string | null
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  className?: string
  alt?: string
}

const sizeClasses = {
  xs: 'w-5 h-5 text-[10px] rounded-md',
  sm: 'w-6 h-6 text-[11px] rounded-lg',
  md: 'w-10 h-10 text-sm rounded-xl',
  lg: 'w-16 h-16 text-xl rounded-2xl',
  xl: 'w-20 h-20 text-2xl rounded-2xl',
}

const iconSizes = {
  xs: 'w-3 h-3',
  sm: 'w-3.5 h-3.5',
  md: 'w-5 h-5',
  lg: 'w-8 h-8',
  xl: 'w-10 h-10',
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  name,
  size = 'md',
  className = '',
  alt,
}) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const isImageFailed = Boolean(src && failedSrc === src)

  const initials = (() => {
    if (!name || !name.trim()) return ''
    const parts = name.trim().split(/\s+/)
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase()
    }
    return name.trim().slice(0, 2).toUpperCase()
  })()

  const containerSize = sizeClasses[size]
  const iconSize = iconSizes[size]

  if (src && !isImageFailed) {
    return (
      <div
        className={`relative inline-flex items-center justify-center overflow-hidden border border-amber-500/30 bg-[#121724] shadow-md flex-shrink-0 ${containerSize} ${className}`}
      >
        <img
          key={src}
          src={src}
          alt={alt || name || 'User Avatar'}
          onError={() => setFailedSrc(src)}
          className="w-full h-full object-cover"
        />
      </div>
    )
  }

  return (
    <div
      className={`relative inline-flex items-center justify-center font-bold font-mono text-amber-400 bg-gradient-to-br from-amber-500/20 to-amber-600/10 border border-amber-500/40 shadow-md shadow-amber-500/5 select-none flex-shrink-0 ${containerSize} ${className}`}
      title={name || 'Typist'}
    >
      {initials ? initials : <User className={`${iconSize} text-amber-400`} />}
    </div>
  )
}
