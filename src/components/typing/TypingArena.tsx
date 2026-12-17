import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { RotateCcw, Quote as QuoteIcon, Settings2 } from 'lucide-react'
import { useTypingTest, useTypingSounds, useAuth } from '../../hooks'
import { Button, Card, Badge, Kbd } from '../ui'
import { formatTime } from '../../utils'
import {
  generateTimePassage,
  generateWordPassage,
  getRandomQuote,
  DEFAULT_CUSTOM_TEXT,
} from '../../data'
import type {
  TestModeConfig,
  QuoteItem,
} from '../../types/typing'
import { ModeSelector } from './ModeSelector'
import { CustomTextModal } from './CustomTextModal'
import { ResultsScreen } from './ResultsScreen'
import { WordDisplay } from './WordDisplay'
import { SoundControl } from './SoundControl'
import { saveCompletedTest } from '../../services/typingService'
import { evaluateTestCompletionGamification } from '../../services/gamificationService'
import type { InsertTypingTestPayload } from '../../types/database'
import type { CompletedTestRecord } from '../../types/stats'
import type { AchievementDefinition, TestXpBreakdown } from '../../types/gamification'
import { AchievementToast } from '../gamification/AchievementToast'

export interface TypingArenaProps {
  initialConfig?: Partial<TestModeConfig>
  onComplete?: () => void
}

const DEFAULT_CONFIG: TestModeConfig = {
  mode: 'time',
  timeLimit: 30,
  wordCount: 25,
  quoteLength: 'all',
  customText: DEFAULT_CUSTOM_TEXT,
}

export const TypingArena: React.FC<TypingArenaProps> = ({
  initialConfig,
  onComplete,
}) => {
  const [modeConfig, setModeConfig] = useState<TestModeConfig>({
    ...DEFAULT_CONFIG,
    ...initialConfig,
  })

  const [customModalOpen, setCustomModalOpen] = useState(false)
  const [activeQuote, setActiveQuote] = useState<QuoteItem | null>(null)

  // Initialize sound engine
  const {
    settings: soundSettings,
    toggleSound,
    updateSettings: updateSoundSettings,
    playKeystroke,
    playCompletion,
  } = useTypingSounds()

  // Generate text based on current mode configuration
  const generateText = useCallback(
    (config: TestModeConfig): { text: string; quote: QuoteItem | null } => {
      switch (config.mode) {
        case 'time': {
          return { text: generateTimePassage(config.timeLimit), quote: null }
        }
        case 'words': {
          return { text: generateWordPassage(config.wordCount), quote: null }
        }
        case 'quote': {
          const q = getRandomQuote(config.quoteLength)
          return { text: q.text, quote: q }
        }
        case 'custom': {
          return { text: config.customText || DEFAULT_CUSTOM_TEXT, quote: null }
        }
        default:
          return { text: generateTimePassage(30), quote: null }
      }
    },
    []
  )

  // Initialize initial passage
  const [passageData, setPassageData] = useState(() => generateText(modeConfig))

  const activeTimeLimit = modeConfig.mode === 'time' ? modeConfig.timeLimit : undefined

  // Mode label for telemetry
  const modeLabel = useMemo(() => {
    switch (modeConfig.mode) {
      case 'time':
        return `time ${modeConfig.timeLimit}s`
      case 'words':
        return `words ${modeConfig.wordCount}`
      case 'quote':
        return `quote (${modeConfig.quoteLength})`
      case 'custom':
        return 'custom'
    }
  }, [modeConfig])

  const { user } = useAuth()
  const [xpBreakdown, setXpBreakdown] = useState<TestXpBreakdown | null>(null)
  const [unlockedToastAchievement, setUnlockedToastAchievement] = useState<AchievementDefinition | null>(null)

  const hasSavedTestRef = useRef(false)
  const handleRestartRef = useRef<() => void>(() => {})
  const [saveStatus, setSaveStatus] = useState<{
    isSaved: boolean
    isCloud: boolean
    error?: string
  } | null>(null)

  const {
    status,
    text,
    currentIndex,
    charStates,
    stats,
    words,
    wpmHistory,
    timeRemaining,
    elapsedSeconds,
    inputRef,
    focusInput,
    reset,
    handleKeyDown,
    handleKeyUp,
  } = useTypingTest({
    text: passageData.text,
    timeLimit: activeTimeLimit,
    mode: modeConfig.mode,
    onKeystroke: (info) => {
      playKeystroke(info.key, info.isCorrect)
    },
    onComplete: () => {
      playCompletion()
    },
    onRestart: () => {
      handleRestartRef.current()
    },
  })

  // Global window listener for Tab + Space shortcut when typing arena is active
  useEffect(() => {
    let tabHeld = false
    let tabTimestamp = 0

    const onWindowKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is interacting with an external form input/textarea
      const target = e.target as HTMLElement | null
      const isExternalInput =
        target &&
        (target.tagName === 'TEXTAREA' ||
          (target.tagName === 'INPUT' && target !== inputRef.current) ||
          target.isContentEditable)

      if (isExternalInput) {
        return
      }

      if (e.key === 'Tab') {
        tabHeld = true
        tabTimestamp = Date.now()
        // Prevent default tab navigation within typing arena to arm shortcut
        e.preventDefault()
        return
      }

      if (e.key === ' ' || e.code === 'Space') {
        const isTabCombo = tabHeld || (tabTimestamp > 0 && Date.now() - tabTimestamp < 1000)
        if (isTabCombo) {
          e.preventDefault()
          tabHeld = false
          tabTimestamp = 0
          handleRestartRef.current()
          return
        }
      } else {
        tabHeld = false
        tabTimestamp = 0
      }
    }

    const onWindowKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        tabHeld = false
      }
    }

    window.addEventListener('keydown', onWindowKeyDown)
    window.addEventListener('keyup', onWindowKeyUp)
    return () => {
      window.removeEventListener('keydown', onWindowKeyDown)
      window.removeEventListener('keyup', onWindowKeyUp)
    }
  }, [inputRef])

  // Auto-focus input on mount
  useEffect(() => {
    focusInput()
  }, [focusInput])

  // Reset saved flag when a new test starts running
  useEffect(() => {
    if (status === 'running') {
      hasSavedTestRef.current = false
    }
  }, [status])

  // Save test record when test completes exactly once and calculate gamification
  useEffect(() => {
    if (status === 'completed' && !hasSavedTestRef.current) {
      hasSavedTestRef.current = true

      const payload: InsertTypingTestPayload = {
        wpm: stats.wpm,
        raw_wpm: stats.rawWpm,
        accuracy: stats.accuracy,
        correct_characters: stats.correctChars,
        incorrect_characters: stats.incorrectChars,
        test_duration: Math.max(1, stats.elapsedSeconds),
        test_mode: modeConfig.mode,
      }

      const completedRecord: CompletedTestRecord = {
        id: 'completed-' + Date.now(),
        timestamp: Date.now(),
        wpm: stats.wpm,
        rawWpm: stats.rawWpm,
        accuracy: stats.accuracy,
        correctChars: stats.correctChars,
        incorrectChars: stats.incorrectChars,
        totalChars: stats.correctChars + stats.incorrectChars,
        durationSeconds: Math.max(1, stats.elapsedSeconds),
        mode: modeConfig.mode,
        modeConfigSummary: modeLabel,
      }

      // Evaluate gamification (XP breakdown and new unlocks)
      evaluateTestCompletionGamification(completedRecord, user?.id)
        .then((gamifyRes) => {
          setXpBreakdown(gamifyRes)
          if (gamifyRes.newAchievements && gamifyRes.newAchievements.length > 0) {
            setUnlockedToastAchievement(gamifyRes.newAchievements[0])
          }
        })
        .catch((err) => {
          console.error('[Gamification] Evaluation error:', err)
        })

      saveCompletedTest(payload)
        .then((result) => {
          setSaveStatus({
            isSaved: result.success,
            isCloud: result.isSavedToCloud,
            error: result.error,
          })
        })
        .catch((err) => {
          setSaveStatus({
            isSaved: false,
            isCloud: false,
            error: err instanceof Error ? err.message : 'Save error',
          })
        })

      if (onComplete) {
        onComplete()
      }
    }
  }, [status, stats, modeConfig.mode, modeLabel, onComplete, user?.id])

  // Handle mode configuration changes
  const handleConfigChange = (newConfig: TestModeConfig) => {
    setModeConfig(newConfig)
    const newPassage = generateText(newConfig)
    setPassageData(newPassage)
    setActiveQuote(newPassage.quote)
    reset(newPassage.text, newConfig.mode === 'time' ? newConfig.timeLimit : undefined)
    hasSavedTestRef.current = false
    setSaveStatus(null)
    setXpBreakdown(null)
    setUnlockedToastAchievement(null)
    focusInput()
  }

  // Handle restart with a fresh passage
  const handleRestart = useCallback(() => {
    const freshPassage = generateText(modeConfig)
    setPassageData(freshPassage)
    setActiveQuote(freshPassage.quote)
    reset(freshPassage.text, activeTimeLimit)
    hasSavedTestRef.current = false
    setSaveStatus(null)
    setXpBreakdown(null)
    setUnlockedToastAchievement(null)
    focusInput()
  }, [generateText, modeConfig, activeTimeLimit, reset, focusInput])

  useEffect(() => {
    handleRestartRef.current = handleRestart
  }, [handleRestart])

  // Handle retry with the same passage
  const handleRetrySame = () => {
    reset(passageData.text, activeTimeLimit)
    hasSavedTestRef.current = false
    setSaveStatus(null)
    setXpBreakdown(null)
    setUnlockedToastAchievement(null)
    focusInput()
  }

  // Handle custom text saved
  const handleCustomTextSave = (customText: string) => {
    const updated = {
      ...modeConfig,
      mode: 'custom' as const,
      customText,
    }
    setModeConfig(updated)
    setPassageData({ text: customText, quote: null })
    setActiveQuote(null)
    reset(customText, undefined)
    focusInput()
  }

  return (
    <div className="space-y-4">
      {/* Test Mode Selector Bar & Sound Control */}
      <div id="settings" className="scroll-mt-24 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <ModeSelector
          config={modeConfig}
          onChange={handleConfigChange}
          onOpenCustomModal={() => setCustomModalOpen(true)}
        />

        <div className="flex items-center gap-2.5">
          {/* Typing Sound Settings Popover */}
          <SoundControl
            settings={soundSettings}
            onToggleSound={toggleSound}
            onUpdateSettings={updateSoundSettings}
          />

          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
            <Settings2 className="w-3.5 h-3.5 text-slate-400" />
            <span>Active:</span>
            <Badge variant="forge" size="sm">
              {modeLabel}
            </Badge>
          </div>
        </div>
      </div>

      {/* Main Typing Arena Container */}
      <Card
        variant="interactive"
        onClick={focusInput}
        className="p-5 sm:p-8 md:p-10 border-[#20293d] bg-[#0f131c] relative select-none cursor-text focus-within:border-amber-500/40 transition-colors shadow-xl"
        aria-label="Typing practice arena"
      >
        {/* Hidden input to capture keystrokes reliably */}
        <input
          ref={inputRef}
          type="text"
          className="opacity-0 absolute -top-10 left-0 w-1 h-1 pointer-events-none"
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
          aria-hidden="true"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck="false"
          tabIndex={0}
        />

        {/* Telemetry Bar (Responsive: Grid on Mobile, Flex on Desktop) */}
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-5 mb-5 border-b border-[#18202e] text-xs font-mono gap-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 items-center gap-4 sm:gap-8">
            <div>
              <span className="text-slate-500 block text-[10px] uppercase tracking-wider">Speed</span>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl sm:text-3xl font-bold text-amber-400">{stats.wpm}</span>
                <span className="text-xs text-slate-500 font-normal">wpm</span>
              </div>
            </div>

            <div>
              <span className="text-slate-500 block text-[10px] uppercase tracking-wider">Accuracy</span>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl sm:text-3xl font-bold text-emerald-400">{stats.accuracy}</span>
                <span className="text-xs text-slate-500 font-normal">%</span>
              </div>
            </div>

            <div>
              <span className="text-slate-500 block text-[10px] uppercase tracking-wider">Words</span>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl sm:text-3xl font-bold text-sky-400">
                  {stats.completedWords}
                </span>
                <span className="text-xs text-slate-500 font-normal">/{stats.totalWords}</span>
              </div>
            </div>

            <div>
              <span className="text-slate-500 block text-[10px] uppercase tracking-wider">
                {activeTimeLimit ? 'Remaining' : 'Time'}
              </span>
              <span className="text-2xl sm:text-3xl font-bold text-slate-200">
                {activeTimeLimit && timeRemaining !== null
                  ? formatTime(timeRemaining)
                  : formatTime(elapsedSeconds)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            {/* Quick Restart Icon Button */}
            <button
              type="button"
              onClick={handleRestart}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#18202f] transition-colors cursor-pointer"
              title="Quick Restart (Shift + Enter)"
              aria-label="Quick restart session"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <span className="hidden md:inline-block">
              <Badge variant="outline" size="sm">
                {modeLabel}
              </Badge>
            </span>
            {status === 'running' && (
              <Badge variant="forge" size="sm" dot>
                Live
              </Badge>
            )}
            {status === 'idle' && (
              <Badge variant="cyan" size="sm" dot>
                Ready
              </Badge>
            )}
            {status === 'completed' && (
              <Badge variant="success" size="sm" dot>
                Finished
              </Badge>
            )}
          </div>
        </div>

        {/* Active Typing View or Results View */}
        {status !== 'completed' ? (
          <div className="space-y-4">
            {/* Word Display with auto-scroll, responsive typography, and caret animation */}
            <WordDisplay
              text={text}
              currentIndex={currentIndex}
              charStates={charStates}
              words={words}
              onFocusInput={focusInput}
            />

            {/* Quote attribution when in quote mode */}
            {modeConfig.mode === 'quote' && (activeQuote || passageData.quote) && (
              <div className="pt-2 text-xs text-slate-400 italic flex items-center gap-2 font-sans border-t border-[#18202e]/60">
                <QuoteIcon className="w-3.5 h-3.5 text-amber-400/70" />
                <span>— {(activeQuote || passageData.quote)?.source}</span>
              </div>
            )}
          </div>
        ) : (
          /* Results View with Recharts WPM graph, metrics, and actions */
          <ResultsScreen
            stats={stats}
            wpmHistory={wpmHistory}
            modeLabel={modeLabel}
            onRetry={handleRetrySame}
            onNewTest={handleRestart}
            saveStatus={saveStatus}
            xpBreakdown={xpBreakdown}
          />
        )}

        {/* Arena Footer Controls (only displayed during active typing or idle) */}
        {status !== 'completed' && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 mt-6 border-t border-[#18202e] text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleRestart}
                leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                className="text-slate-400 hover:text-white"
              >
                Restart Session
              </Button>
              <span className="text-slate-600">·</span>
              <span className="text-slate-400">
                {status === 'idle'
                  ? 'Click text or start typing to begin'
                  : 'Type to complete passage'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-slate-400">
              <Kbd>shift</Kbd>
              <span>+</span>
              <Kbd>enter</Kbd>
              <span className="text-slate-500 ml-1">to instant restart</span>
            </div>
          </div>
        )}
      </Card>

      {/* Custom Text Configuration Modal */}
      <CustomTextModal
        isOpen={customModalOpen}
        initialText={modeConfig.customText}
        onClose={() => setCustomModalOpen(false)}
        onSave={handleCustomTextSave}
      />

      {/* Achievement Unlock Toast Notification */}
      <AchievementToast
        achievement={unlockedToastAchievement}
        onClose={() => setUnlockedToastAchievement(null)}
      />
    </div>
  )
}
