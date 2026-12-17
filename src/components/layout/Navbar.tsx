import React, { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Keyboard,
  Trophy,
  BarChart2,
  Settings,
  LogIn,
  LogOut,
  Menu,
  X,
  Flame,
  Award,
  Brain,
} from 'lucide-react'
import { Button, Container, Badge, Kbd, Avatar } from '../ui'
import { useAuth } from '../../hooks'
import { UserMenu } from '../auth'

export interface NavbarProps {
  onOpenLoginModal?: () => void
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenLoginModal: _onOpenLoginModal }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const location = useLocation()
  const { isAuthenticated, user, signOut, isLoading } = useAuth()

  const navLinks = [
    { label: 'Practice', href: '/#typing-arena', icon: Keyboard },
    { label: 'AI Coach', href: '/ai-coach', icon: Brain },
    { label: 'Leaderboard', href: '/leaderboard', icon: Trophy },
    { label: 'Achievements', href: '/achievements', icon: Award },
    { label: 'Analytics', href: '/#analytics', icon: BarChart2 },
    { label: 'Settings', href: '/#settings', icon: Settings },
  ]

  const handleHashNavigation = (href: string) => {
    setMobileMenuOpen(false)
    if (href.includes('#') && location.pathname === '/') {
      const targetId = href.split('#')[1]
      const targetEl = document.getElementById(targetId)
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth' })
      }
    }
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#1e2638] bg-[#0b0e14]/90 backdrop-blur-md">
      <Container size="lg" className="flex h-16 items-center justify-between">
        {/* Brand Logo */}
        <Link
          to="/"
          className="group flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-lg p-1 -ml-1 transition-opacity hover:opacity-90"
          aria-label="TypeForge Home"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500 text-neutral-950 font-bold shadow-md shadow-amber-500/15 group-hover:scale-105 transition-transform duration-150">
            <Flame className="h-5 w-5 fill-neutral-950 stroke-neutral-950" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold tracking-tight text-white font-sans">
              TypeForge
            </span>
            <span className="hidden sm:inline-block">
              <Badge variant="forge" size="sm">
                v1.0
              </Badge>
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Main Navigation">
          {navLinks.map((link) => {
            const Icon = link.icon
            const hashPart = link.href.includes('#') ? `#${link.href.split('#')[1]}` : ''
            const isActive = hashPart
              ? location.pathname === '/' &&
                (location.hash === hashPart || (hashPart === '#typing-arena' && !location.hash))
              : location.pathname === link.href
            const className = `flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 ${
              isActive
                ? 'text-white bg-[#161c28]'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#121620]'
            }`

            return (
              <Link
                key={link.label}
                to={link.href}
                onClick={() => handleHashNavigation(link.href)}
                className={className}
              >
                <Icon className="h-3.5 w-3.5 text-slate-400" />
                <span>{link.label}</span>
              </Link>
            )
          })}
        </nav>

        {/* Right Action CTA & Mobile Toggle */}
        <div className="flex items-center gap-2.5">
          <div className="hidden lg:flex items-center gap-1 text-[11px] text-slate-500 mr-2">
            <Kbd>esc</Kbd>
            <span>menu</span>
          </div>

          {isLoading ? (
            <div className="h-8 w-20 rounded-xl bg-[#141a27] border border-[#222c40] animate-pulse" />
          ) : isAuthenticated ? (
            <div className="flex items-center gap-1.5">
              <UserMenu />
              <button
                type="button"
                onClick={async () => {
                  await signOut()
                }}
                title="Sign Out"
                aria-label="Sign Out"
                className="hidden sm:flex items-center justify-center p-1.5 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link to="/login">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<LogIn className="h-3.5 w-3.5" />}
              >
                Sign In
              </Button>
            </Link>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden flex items-center justify-center p-2 rounded-lg text-slate-400 hover:text-white hover:bg-[#161c28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </Container>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-[#1e2638] bg-[#0d111a] px-4 py-4 space-y-3 animate-in fade-in slide-in-from-top-2 duration-150">
          {navLinks.map((link) => {
            const Icon = link.icon

            return (
              <Link
                key={link.label}
                to={link.href}
                onClick={() => handleHashNavigation(link.href)}
                className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-slate-300 hover:text-white hover:bg-[#161c28] transition-colors"
              >
                <Icon className="h-4 w-4 text-slate-400" />
                <span>{link.label}</span>
              </Link>
            )
          })}

          {/* Mobile Auth Actions */}
          <div className="pt-2 border-t border-[#1e2638] space-y-2">
            {isLoading ? (
              <div className="h-9 w-full rounded-lg bg-[#141a27] animate-pulse" />
            ) : isAuthenticated ? (
              <div className="space-y-2 px-1">
                <div className="flex items-center gap-2.5 p-2 rounded-lg bg-[#141a27] border border-[#1e2638]">
                  <Avatar
                    src={user?.user_metadata?.avatar_url}
                    name={user?.user_metadata?.display_name || user?.email?.split('@')[0]}
                    size="sm"
                  />
                  <div className="overflow-hidden min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-white truncate">
                        {user?.user_metadata?.display_name || user?.email?.split('@')[0]}
                      </span>
                      <Badge variant="cyan" size="sm">
                        Active
                      </Badge>
                    </div>
                    <span className="text-[11px] text-slate-400 truncate block">{user?.email}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center py-2 px-3 rounded-lg bg-[#151c2a] text-xs text-slate-200 hover:bg-[#1d273a] transition-colors"
                  >
                    Profile
                  </Link>
                  <button
                    type="button"
                    onClick={async () => {
                      setMobileMenuOpen(false)
                      await signOut()
                    }}
                    className="flex items-center justify-center py-2 px-3 rounded-lg bg-rose-500/10 text-xs text-rose-400 hover:bg-rose-500/20 transition-colors"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="block w-full"
              >
                <Button
                  variant="primary"
                  size="sm"
                  className="w-full"
                  leftIcon={<LogIn className="h-3.5 w-3.5 fill-neutral-950 stroke-neutral-950" />}
                >
                  Sign In / Sign Up
                </Button>
              </Link>
            )}
          </div>

          <div className="pt-2 border-t border-[#1e2638] flex items-center justify-between text-xs text-slate-500 px-1">
            <span>TypeForge Platform</span>
            <Badge variant="cyan" size="sm" dot>
              Online
            </Badge>
          </div>
        </div>
      )}
    </header>
  )
}
