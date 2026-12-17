import React from 'react'
import { Clock, Target, Quote, FileCode, Edit3 } from 'lucide-react'
import type {
  TestMode,
  TimeOption,
  WordsOption,
  QuoteLengthOption,
  TestModeConfig,
} from '../../types/typing'

export interface ModeSelectorProps {
  config: TestModeConfig
  onChange: (newConfig: TestModeConfig) => void
  onOpenCustomModal: () => void
}

const TIME_OPTIONS: TimeOption[] = [15, 30, 60, 120]
const WORDS_OPTIONS: WordsOption[] = [10, 25, 50, 100]
const QUOTE_OPTIONS: QuoteLengthOption[] = ['all', 'short', 'medium', 'long']

export const ModeSelector: React.FC<ModeSelectorProps> = ({
  config,
  onChange,
  onOpenCustomModal,
}) => {
  const handleModeChange = (mode: TestMode) => {
    if (mode === 'custom' && !config.customText) {
      onOpenCustomModal()
    }
    onChange({
      ...config,
      mode,
    })
  }

  const handleTimeChange = (timeLimit: TimeOption) => {
    onChange({
      ...config,
      timeLimit,
    })
  }

  const handleWordsChange = (wordCount: WordsOption) => {
    onChange({
      ...config,
      wordCount,
    })
  }

  const handleQuoteLengthChange = (quoteLength: QuoteLengthOption) => {
    onChange({
      ...config,
      quoteLength,
    })
  }

  return (
    <div
      className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#121620] border border-[#1e2638] text-xs select-none"
      role="toolbar"
      aria-label="Typing test configuration controls"
    >
      {/* Primary Mode Buttons */}
      <div className="flex items-center gap-1" role="radiogroup" aria-label="Test Mode">
        <button
          type="button"
          onClick={() => handleModeChange('time')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
            config.mode === 'time'
              ? 'bg-[#1a2130] text-amber-400 font-semibold shadow-xs border border-amber-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-[#161c28] border border-transparent'
          }`}
          aria-pressed={config.mode === 'time'}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>time</span>
        </button>

        <button
          type="button"
          onClick={() => handleModeChange('words')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
            config.mode === 'words'
              ? 'bg-[#1a2130] text-amber-400 font-semibold shadow-xs border border-amber-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-[#161c28] border border-transparent'
          }`}
          aria-pressed={config.mode === 'words'}
        >
          <Target className="w-3.5 h-3.5" />
          <span>words</span>
        </button>

        <button
          type="button"
          onClick={() => handleModeChange('quote')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
            config.mode === 'quote'
              ? 'bg-[#1a2130] text-amber-400 font-semibold shadow-xs border border-amber-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-[#161c28] border border-transparent'
          }`}
          aria-pressed={config.mode === 'quote'}
        >
          <Quote className="w-3.5 h-3.5" />
          <span>quote</span>
        </button>

        <button
          type="button"
          onClick={() => handleModeChange('custom')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
            config.mode === 'custom'
              ? 'bg-[#1a2130] text-amber-400 font-semibold shadow-xs border border-amber-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-[#161c28] border border-transparent'
          }`}
          aria-pressed={config.mode === 'custom'}
        >
          <FileCode className="w-3.5 h-3.5" />
          <span>custom</span>
        </button>
      </div>

      {/* Divider */}
      <div className="h-4 w-[1px] bg-[#1e2638] mx-1 hidden sm:block" aria-hidden="true" />

      {/* Sub-Options based on Selected Mode */}
      {config.mode === 'time' && (
        <div className="flex items-center gap-1" role="group" aria-label="Time Duration Options">
          {TIME_OPTIONS.map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => handleTimeChange(sec)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-mono transition-all cursor-pointer ${
                config.timeLimit === sec
                  ? 'bg-amber-500/15 text-amber-400 font-bold border border-amber-500/30 shadow-xs'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#18202f] border border-transparent'
              }`}
              aria-pressed={config.timeLimit === sec}
            >
              {sec}s
            </button>
          ))}
        </div>
      )}

      {config.mode === 'words' && (
        <div className="flex items-center gap-1" role="group" aria-label="Word Count Options">
          {WORDS_OPTIONS.map((count) => (
            <button
              key={count}
              type="button"
              onClick={() => handleWordsChange(count)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-mono transition-all cursor-pointer ${
                config.wordCount === count
                  ? 'bg-amber-500/15 text-amber-400 font-bold border border-amber-500/30 shadow-xs'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#18202f] border border-transparent'
              }`}
              aria-pressed={config.wordCount === count}
            >
              {count}
            </button>
          ))}
        </div>
      )}

      {config.mode === 'quote' && (
        <div className="flex items-center gap-1" role="group" aria-label="Quote Length Options">
          {QUOTE_OPTIONS.map((len) => (
            <button
              key={len}
              type="button"
              onClick={() => handleQuoteLengthChange(len)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-mono transition-all cursor-pointer ${
                config.quoteLength === len
                  ? 'bg-amber-500/15 text-amber-400 font-bold border border-amber-500/30 shadow-xs'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#18202f] border border-transparent'
              }`}
              aria-pressed={config.quoteLength === len}
            >
              {len}
            </button>
          ))}
        </div>
      )}

      {config.mode === 'custom' && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onOpenCustomModal}
            className="flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] text-amber-400 bg-amber-500/15 border border-amber-500/30 hover:bg-amber-500/25 transition-all cursor-pointer font-medium"
          >
            <Edit3 className="w-3 h-3" />
            <span>edit custom text</span>
          </button>
        </div>
      )}
    </div>
  )
}
