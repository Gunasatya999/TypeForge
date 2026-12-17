import React, { useState } from 'react'
import { X, FileCode, Check, Sparkles, Terminal } from 'lucide-react'
import { Button, Card, Heading, Text, Badge } from '../ui'

export interface CustomTextModalProps {
  isOpen: boolean
  initialText: string
  onClose: () => void
  onSave: (customText: string) => void
}

const PRESETS = [
  {
    name: 'TypeScript Interface',
    text: 'interface TelemetryRecord { readonly id: string; wpm: number; accuracy: number; timestamp: number; isValid: boolean; }',
  },
  {
    name: 'Binary Search Algorithm',
    text: 'function binarySearch(arr: number[], target: number): number { let left = 0; let right = arr.length - 1; while (left <= right) { const mid = Math.floor((left + right) / 2); if (arr[mid] === target) return mid; if (arr[mid] < target) left = mid + 1; else right = mid - 1; } return -1; }',
  },
  {
    name: 'Clean Architecture Quote',
    text: 'Architectures are not about frameworks. Good architectures are centered on use cases so that engineers can safely deliver business value without external coupling.',
  },
]

export const CustomTextModal: React.FC<CustomTextModalProps> = ({
  isOpen,
  initialText,
  onClose,
  onSave,
}) => {
  const [inputText, setInputText] = useState(initialText)

  if (!isOpen) return null

  const wordCount = inputText.trim() ? inputText.trim().split(/\s+/).length : 0
  const charCount = inputText.length

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputText.trim()) return
    onSave(inputText.trim())
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-text-title"
    >
      <Card
        variant="highlight"
        className="w-full max-w-xl bg-[#111622] border-[#222c40] p-6 space-y-6 shadow-2xl relative"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1a2336] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer"
          aria-label="Close dialog"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <FileCode className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <Heading as="h3" id="custom-text-title" className="text-lg">
                Custom Text Mode
              </Heading>
              <Badge variant="forge" size="sm">
                Custom Mode
              </Badge>
            </div>
            <Text variant="small" className="text-slate-400">
              Paste or type your own practice passage, code snippet, or notes.
            </Text>
          </div>
        </div>

        {/* Preset quick buttons */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Quick Presets:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => setInputText(preset.text)}
                className="text-xs px-2.5 py-1.5 rounded-md bg-[#161d2b] border border-[#232f46] text-slate-300 hover:text-white hover:border-amber-500/40 transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Terminal className="w-3 h-3 text-slate-400" />
                <span>{preset.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="custom-textarea" className="text-xs font-medium text-slate-300">
              Text to Practice:
            </label>
            <textarea
              id="custom-textarea"
              rows={5}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Paste custom text or code here..."
              className="w-full p-3 rounded-lg bg-[#0b0e14] border border-[#1e2638] text-slate-200 font-mono text-sm focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 placeholder:text-slate-600 resize-none"
              autoFocus
            />
            <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
              <span>{charCount} characters</span>
              <span>{wordCount} words</span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="ghost" size="md" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={!inputText.trim()}
              leftIcon={<Check className="w-4 h-4" />}
            >
              Apply Text & Start
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
