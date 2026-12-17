import React, { useState, useRef, useEffect } from 'react'
import { Volume2, VolumeX, Sliders, Check } from 'lucide-react'
import type { SoundSettings } from '../../types/typing'

export interface SoundControlProps {
  settings: SoundSettings
  onToggleSound: () => void
  onUpdateSettings: (updates: Partial<SoundSettings>) => void
}

export const SoundControl: React.FC<SoundControlProps> = ({
  settings,
  onToggleSound,
  onUpdateSettings,
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      window.addEventListener('keydown', handleKeyDown)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const volumePercent = Math.round(settings.volume * 100)

  return (
    <div className="relative inline-block" ref={menuRef}>
      <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#141a27] border border-[#20293d] text-xs">
        {/* Quick Mute / Unmute Button */}
        <button
          type="button"
          onClick={onToggleSound}
          className={`p-1.5 rounded-md transition-colors ${
            settings.enabled
              ? 'text-amber-400 hover:text-amber-300 hover:bg-[#1a2336]'
              : 'text-slate-500 hover:text-slate-400 hover:bg-[#1a2336]'
          }`}
          title={settings.enabled ? 'Mute typing sounds' : 'Enable typing sounds'}
          aria-label={settings.enabled ? 'Mute typing sounds' : 'Enable typing sounds'}
        >
          {settings.enabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
        </button>

        {/* Settings Popover Trigger */}
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={`px-2 py-1 rounded-md text-[11px] font-mono transition-colors flex items-center gap-1 ${
            isOpen ? 'bg-[#1e273c] text-white' : 'text-slate-400 hover:text-slate-200 hover:bg-[#182133]'
          }`}
          aria-expanded={isOpen}
          aria-haspopup="true"
          title="Sound settings"
        >
          <Sliders className="w-3 h-3" />
          <span>{settings.enabled ? `${volumePercent}%` : 'Off'}</span>
        </button>
      </div>

      {/* Settings Popover */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-64 p-3.5 rounded-xl bg-[#0f141f] border border-[#222c40] shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150 space-y-3.5 font-sans text-xs">
          <div className="flex items-center justify-between border-b border-[#1b2333] pb-2">
            <span className="font-semibold text-slate-200">Typing Sound Engine</span>
            <button
              type="button"
              onClick={onToggleSound}
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                settings.enabled
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {settings.enabled ? 'Enabled' : 'Muted'}
            </button>
          </div>

          {/* Volume Slider */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-slate-400 text-[11px]">
              <span>Master Volume</span>
              <span className="font-mono text-slate-200">{volumePercent}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={volumePercent}
              onChange={(e) =>
                onUpdateSettings({ volume: Math.max(0, Math.min(1, Number(e.target.value) / 100)) })
              }
              disabled={!settings.enabled}
              className="w-full accent-amber-500 bg-[#161d2b] h-1.5 rounded-lg appearance-none cursor-pointer disabled:opacity-40"
            />
          </div>

          {/* Toggles */}
          <div className="space-y-2 pt-1 border-t border-[#1b2333]">
            {/* Error Sounds Toggle */}
            <label className="flex items-center justify-between cursor-pointer py-0.5 text-slate-300 hover:text-white">
              <span className="text-[11px]">Error Sound Feedback</span>
              <input
                type="checkbox"
                checked={settings.errorSound}
                onChange={(e) => onUpdateSettings({ errorSound: e.target.checked })}
                disabled={!settings.enabled}
                className="hidden"
              />
              <div
                className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                  settings.errorSound && settings.enabled
                    ? 'bg-amber-500 border-amber-500 text-neutral-950'
                    : 'border-[#2d3a54] bg-[#121620]'
                }`}
              >
                {settings.errorSound && settings.enabled && <Check className="w-3 h-3 stroke-[3]" />}
              </div>
            </label>

            {/* Completion Sound Toggle */}
            <label className="flex items-center justify-between cursor-pointer py-0.5 text-slate-300 hover:text-white">
              <span className="text-[11px]">Test Completion Chime</span>
              <input
                type="checkbox"
                checked={settings.completionSound}
                onChange={(e) => onUpdateSettings({ completionSound: e.target.checked })}
                disabled={!settings.enabled}
                className="hidden"
              />
              <div
                className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                  settings.completionSound && settings.enabled
                    ? 'bg-amber-500 border-amber-500 text-neutral-950'
                    : 'border-[#2d3a54] bg-[#121620]'
                }`}
              >
                {settings.completionSound && settings.enabled && <Check className="w-3 h-3 stroke-[3]" />}
              </div>
            </label>
          </div>
        </div>
      )}
    </div>
  )
}
