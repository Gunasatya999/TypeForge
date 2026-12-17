export type CharacterState = 'untouched' | 'correct' | 'incorrect'

export type TestStatus = 'idle' | 'running' | 'completed'

export type TestMode = 'time' | 'words' | 'quote' | 'custom'

export type TimeOption = 15 | 30 | 60 | 120

export type WordsOption = 10 | 25 | 50 | 100

export type QuoteLengthOption = 'all' | 'short' | 'medium' | 'long'

export interface QuoteItem {
  id: string
  text: string
  source: string
  length: 'short' | 'medium' | 'long'
}

export interface TestModeConfig {
  mode: TestMode
  timeLimit: TimeOption
  wordCount: WordsOption
  quoteLength: QuoteLengthOption
  customText: string
}

export interface WpmHistoryPoint {
  second: number
  wpm: number
  rawWpm: number
  errors: number
}

export interface WordInfo {
  wordIndex: number
  text: string
  startIndex: number
  endIndex: number
  terminatingSpaceIndex: number | null
}

export interface WordTrackingStats {
  currentWordIndex: number
  currentWord: string
  completedWords: number
  correctWords: number
  incorrectWords: number
  totalWords: number
  currentWordErrors: number
  completedWordAccuracy: number
}

export interface TypingStats {
  wpm: number
  rawWpm: number
  accuracy: number
  correctChars: number
  incorrectChars: number
  totalTypedChars: number
  elapsedSeconds: number
  mistakes: number
  completedWords: number
  correctWords: number
  incorrectWords: number
  totalWords: number
}

export interface SoundSettings {
  enabled: boolean
  volume: number // 0.0 to 1.0
  errorSound: boolean
  completionSound: boolean
}

export interface TypingTestConfig {
  text: string
  timeLimit?: number // in seconds, e.g. 15, 30, 60, 120
  mode?: TestMode
  onKeystroke?: (info: {
    key: string
    isCorrect: boolean
    isBackspace: boolean
    isSpace: boolean
  }) => void
  onComplete?: () => void
  onRestart?: () => void
}

export interface UseTypingTestReturn {
  status: TestStatus
  text: string
  currentIndex: number
  charStates: CharacterState[]
  stats: TypingStats
  wordStats: WordTrackingStats
  words: WordInfo[]
  wpmHistory: WpmHistoryPoint[]
  timeRemaining: number | null
  elapsedSeconds: number
  inputRef: React.RefObject<HTMLInputElement | null>
  containerRef: React.RefObject<HTMLDivElement | null>
  focusInput: () => void
  reset: (newText?: string, newTimeLimit?: number) => void
  handleKeyDown: (e: React.KeyboardEvent | KeyboardEvent) => void
  handleKeyUp: (e: React.KeyboardEvent | KeyboardEvent) => void
}
