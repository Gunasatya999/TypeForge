import React, { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LogOut, User as UserIcon, ChevronDown, Shield, Sparkles, Award, Brain } from 'lucide-react'
import { useAuth } from '../../hooks'
import { Badge, Avatar } from '../ui'

export const UserMenu: React.FC = () => {
  const { user, signOut } = useAuth()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  if (!user) return null

  const displayName =
    user.user_metadata?.display_name || user.email?.split('@')[0] || 'Typist'
  const email = user.email || ''
  const avatarUrl = user.user_metadata?.avatar_url || null

  const handleSignOut = async () => {
    setDropdownOpen(false)
    await signOut()
    navigate('/')
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setDropdownOpen(!dropdownOpen)}
        className="flex items-center gap-2.5 p-1 sm:px-2.5 sm:py-1 rounded-xl bg-[#141a27] border border-[#222c40] hover:border-amber-400/50 hover:bg-[#1a2336] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 transition-all text-xs font-mono text-slate-200"
        aria-expanded={dropdownOpen}
        aria-haspopup="true"
        aria-label="User navigation menu"
      >
        <Avatar src={avatarUrl} name={displayName} size="sm" />
        <span className="hidden sm:inline font-sans text-xs font-medium text-slate-200 max-w-[120px] truncate">
          {displayName}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${
            dropdownOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Dropdown Menu */}
      {dropdownOpen && (
        <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-[#0f141f] border border-[#222c40] shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150 font-sans">
          {/* User Details Header */}
          <div className="flex items-center gap-2.5 px-3 py-2.5 border-b border-[#1b2333] mb-1">
            <Avatar src={avatarUrl} name={displayName} size="sm" />
            <div className="overflow-hidden min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-semibold text-white truncate">{displayName}</span>
                <Badge variant="cyan" size="sm">
                  Pro
                </Badge>
              </div>
              <span className="text-[11px] text-slate-400 truncate block mt-0.5">{email}</span>
            </div>
          </div>

          {/* Links */}
          <div className="space-y-0.5">
            <Link
              to="/profile"
              onClick={() => setDropdownOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-slate-300 hover:text-white hover:bg-[#182133] transition-colors"
            >
              <UserIcon className="w-3.5 h-3.5 text-amber-400" />
              <span>Typist Profile</span>
            </Link>

            <Link
              to="/ai-coach"
              onClick={() => setDropdownOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-slate-300 hover:text-white hover:bg-[#182133] transition-colors"
            >
              <Brain className="w-3.5 h-3.5 text-amber-400" />
              <span>AI Typing Coach</span>
            </Link>

            <Link
              to="/achievements"
              onClick={() => setDropdownOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-slate-300 hover:text-white hover:bg-[#182133] transition-colors"
            >
              <Award className="w-3.5 h-3.5 text-amber-400" />
              <span>Achievements & XP</span>
            </Link>

            <div className="flex items-center justify-between px-3 py-2 text-[11px] text-slate-500">
              <span className="flex items-center gap-1.5">
                <Shield className="w-3 h-3 text-emerald-400" />
                <span>Supabase Auth</span>
              </span>
              <Sparkles className="w-3 h-3 text-amber-400" />
            </div>
          </div>

          {/* Sign Out Button */}
          <div className="pt-1 mt-1 border-t border-[#1b2333]">
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors text-left"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
