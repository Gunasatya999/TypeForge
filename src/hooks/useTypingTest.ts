import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import type {
  CharacterState,
  TestStatus,
  TypingStats,
  WpmHistoryPoint,
  TypingTestConfig,
  UseTypingTestReturn,
  WordInfo,
  WordTrackingStats,
} from '../types/typing'
import {
  calculateWpm,
  calculateRawWpm,
  calculateAccuracy,
} from '../utils/typingCalculations'
import { parseWords, deriveWordTracking } from '../utils/wordProcessing'
import { generateWordPassage } from '../data/typingPassages'

export function useTypingTest(config: TypingTestConfig): UseTypingTestReturn {
  const {
    text: initialText,
    timeLimit: initialTimeLimit,
    onKeystroke,
    onComplete,
    onRestart,
  } = config

  const [text, setText] = useState<string>(initialText)
  const [timeLimit, setTimeLimit] = useState<number | undefined>(initialTimeLimit)
  const [status, setStatus] = useState<TestStatus>('idle')
  const [currentIndex, setCurrentIndex] = useState<number>(0)
  const [charStates, setCharStates] = useState<CharacterState[]>(() =>
    Array(initialText.length).fill('untouched')
  )
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0)
  const [totalTypedChars, setTotalTypedChars] = useState<number>(0)
  const [mistakes, setMistakes] = useState<number>(0)
  const [wpmHistory, setWpmHistory] = useState<WpmHistoryPoint[]>([])

  // Parse words reliably
  const words = useMemo<WordInfo[]>(() => parseWords(text), [text])

  // Derive correct & incorrect characters directly from charStates to eliminate double-counting on backspace
  const correctChars = useMemo<number>(
    () => charStates.filter((s) => s === 'correct').length,
    [charStates]
  )
  const incorrectChars = useMemo<number>(
    () => charStates.filter((s) => s === 'incorrect').length,
    [charStates]
  )

  // Derive comprehensive word tracking stats
  const wordStats = useMemo<WordTrackingStats>(
    () => deriveWordTracking(words, currentIndex, charStates),
    [words, currentIndex, charStates]
  )

  // Refs for real-time calculations and timer management
  const startTimeRef = useRef<number | null>(null)
  const timerRef = useRef<number | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  // Mutable refs to prevent stale closures inside timer interval
  const correctCharsRef = useRef(0)
  const totalTypedCharsRef = useRef(0)
  const mistakesRef = useRef(0)
  const statusRef = useRef<TestStatus>('idle')
  const currentIndexRef = useRef(0)
  const textRef = useRef(text)
  const timeLimitRef = useRef<number | undefined>(initialTimeLimit)
  const onKeystrokeRef = useRef(onKeystroke)
  const onCompleteRef = useRef(onComplete)
  const onRestartRef = useRef(onRestart)
  const tabPressedRef = useRef(false)
  const tabTimestampRef = useRef(0)

  useEffect(() => {
    correctCharsRef.current = correctChars
  }, [correctChars])

  useEffect(() => {
    totalTypedCharsRef.current = totalTypedChars
  }, [totalTypedChars])

  useEffect(() => {
    mistakesRef.current = mistakes
  }, [mistakes])

  useEffect(() => {
    statusRef.current = status
  }, [status])

  useEffect(() => {
    currentIndexRef.current = currentIndex
  }, [currentIndex])

  useEffect(() => {
    textRef.current = text
  }, [text])

  useEffect(() => {
    timeLimitRef.current = timeLimit
  }, [timeLimit])

  useEffect(() => {
    onKeystrokeRef.current = onKeystroke
  }, [onKeystroke])

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    onRestartRef.current = onRestart
  }, [onRestart])

  // Stop the timer cleanly
  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  // Complete test
  const completeTest = useCallback(() => {
    stopTimer()
    setStatus('completed')
    statusRef.current = 'completed'

    const finalElapsed = startTimeRef.current
      ? Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000))
      : 1

    setElapsedSeconds(finalElapsed)
    const finalWpm = calculateWpm(correctCharsRef.current, finalElapsed)
    const finalRaw = calculateRawWpm(totalTypedCharsRef.current, finalElapsed)

    setWpmHistory((prev) => [
      ...prev,
      {
        second: finalElapsed,
        wpm: finalWpm,
        rawWpm: finalRaw,
        errors: mistakesRef.current,
      },
    ])

    if (onCompleteRef.current) {
      onCompleteRef.current()
    }
  }, [stopTimer])

  // Start the timer
  const startTimer = useCallback(() => {
    stopTimer()
    startTimeRef.current = Date.now()
    setStatus('running')
    statusRef.current = 'running'

    timerRef.current = window.setInterval(() => {
      if (!startTimeRef.current) return

      const now = Date.now()
      const elapsed = Math.floor((now - startTimeRef.current) / 1000)
      setElapsedSeconds(elapsed)

      // Check if timeLimit is reached in Time mode
      const limit = timeLimitRef.current
      if (limit && elapsed >= limit) {
        completeTest()
        return
      }

      // Record telemetry history point once every second
      const currentWpm = calculateWpm(correctCharsRef.current, Math.max(1, elapsed))
      const currentRaw = calculateRawWpm(totalTypedCharsRef.current, Math.max(1, elapsed))

      setWpmHistory((prev) => {
        if (prev.length > 0 && prev[prev.length - 1].second === elapsed) {
          return prev
        }
        return [
          ...prev,
          {
            second: elapsed,
            wpm: currentWpm,
            rawWpm: currentRaw,
            errors: mistakesRef.current,
          },
        ]
      })
    }, 500)
  }, [completeTest, stopTimer])

  // Reset the test state
  const reset = useCallback(
    (newText?: string, newTimeLimit?: number) => {
      stopTimer()
      const nextText = newText !== undefined ? newText : initialText
      const nextLimit = newTimeLimit !== undefined ? newTimeLimit : initialTimeLimit

      setText(nextText)
      textRef.current = nextText
      setTimeLimit(nextLimit)
      timeLimitRef.current = nextLimit

      setStatus('idle')
      statusRef.current = 'idle'
      setCurrentIndex(0)
      currentIndexRef.current = 0
      setCharStates(Array(nextText.length).fill('untouched'))
      setElapsedSeconds(0)
      setTotalTypedChars(0)
      totalTypedCharsRef.current = 0
      setMistakes(0)
      mistakesRef.current = 0
      setWpmHistory([])
      startTimeRef.current = null
      tabPressedRef.current = false
      tabTimestampRef.current = 0

      if (inputRef.current) {
        inputRef.current.value = ''
        inputRef.current.focus()
      }
    },
    [initialText, initialTimeLimit, stopTimer]
  )

  // Focus utility
  const focusInput = useCallback(() => {
    if (inputRef.current) {
      inputRef.current.focus()
    }
  }, [])

  // Handle keyboard events with high performance and zero lag
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent | KeyboardEvent) => {
      // 1. Tab keypress detection (prevents tabbing out and arms the Tab + Space shortcut)
      if (e.key === 'Tab') {
        e.preventDefault()
        tabPressedRef.current = true
        tabTimestampRef.current = Date.now()
        return
      }

      // 2. Check for Tab + Space restart combination
      if (e.key === ' ' || e.code === 'Space') {
        const isTabCombo =
          tabPressedRef.current ||
          (tabTimestampRef.current > 0 && Date.now() - tabTimestampRef.current < 1000)

        if (isTabCombo) {
          e.preventDefault()
          tabPressedRef.current = false
          tabTimestampRef.current = 0
          if (onRestartRef.current) {
            onRestartRef.current()
          } else {
            reset()
          }
          return
        }
      } else {
        // Any other key resets Tab sequence
        tabPressedRef.current = false
        tabTimestampRef.current = 0
      }

      // Also support Shift + Enter shortcut
      if (e.key === 'Enter' && e.shiftKey) {
        e.preventDefault()
        if (onRestartRef.current) {
          onRestartRef.current()
        } else {
          reset()
        }
        return
      }

      // If test is completed, ignore typing keys
      if (statusRef.current === 'completed') {
        return
      }

      // Ignore modifier keys
      if (
        e.key === 'Shift' ||
        e.key === 'Control' ||
        e.key === 'Alt' ||
        e.key === 'Meta' ||
        e.key === 'CapsLock' ||
        e.key === 'Escape'
      ) {
        return
      }

      // Handle Backspace
      if (e.key === 'Backspace') {
        e.preventDefault()
        const idx = currentIndexRef.current
        if (idx <= 0) return

        // Support Ctrl+Backspace / Alt+Backspace for whole-word deletion
        if (e.ctrlKey || e.altKey) {
          const currentText = textRef.current
          let targetIndex = idx - 1

          // Skip trailing spaces
          while (targetIndex > 0 && currentText[targetIndex] === ' ') {
            targetIndex--
          }
          // Move back to beginning of previous word
          while (targetIndex > 0 && currentText[targetIndex - 1] !== ' ') {
            targetIndex--
          }

          setCharStates((prev) => {
            const next = [...prev]
            for (let i = targetIndex; i < idx; i++) {
              next[i] = 'untouched'
            }
            return next
          })
          setCurrentIndex(targetIndex)
          currentIndexRef.current = targetIndex

          if (onKeystrokeRef.current) {
            onKeystrokeRef.current({
              key: 'Backspace',
              isCorrect: true,
              isBackspace: true,
              isSpace: false,
            })
          }
          return
        }

        // Standard single-character Backspace
        const prevIndex = idx - 1
        setCharStates((prev) => {
          const next = [...prev]
          next[prevIndex] = 'untouched'
          return next
        })
        setCurrentIndex(prevIndex)
        currentIndexRef.current = prevIndex

        if (onKeystrokeRef.current) {
          onKeystrokeRef.current({
            key: 'Backspace',
            isCorrect: true,
            isBackspace: true,
            isSpace: false,
          })
        }
        return
      }

      // Prevent page scrolling on Space key
      if (e.key === ' ') {
        e.preventDefault()
      }

      // Only handle printable characters (length === 1)
      if (e.key.length !== 1) {
        return
      }

      // Start timer on first valid keystroke
      if (statusRef.current === 'idle') {
        startTimer()
      }

      const activeText = textRef.current
      const activeIdx = currentIndexRef.current

      if (activeIdx >= activeText.length) {
        return
      }

      const expectedChar = activeText[activeIdx]
      const typedChar = e.key
      const isCorrect = typedChar === expectedChar

      setTotalTypedChars((prev) => prev + 1)
      totalTypedCharsRef.current += 1

      if (!isCorrect) {
        setMistakes((prev) => prev + 1)
        mistakesRef.current += 1
      }

      setCharStates((prev) => {
        const next = [...prev]
        next[activeIdx] = isCorrect ? 'correct' : 'incorrect'
        return next
      })

      const nextIndex = activeIdx + 1
      setCurrentIndex(nextIndex)
      currentIndexRef.current = nextIndex

      if (onKeystrokeRef.current) {
        onKeystrokeRef.current({
          key: typedChar,
          isCorrect,
          isBackspace: false,
          isSpace: typedChar === ' ',
        })
      }

      // Check if current passage has been fully typed
      if (nextIndex >= activeText.length) {
        // In Time mode, dynamically append additional words so user can keep typing until timer expires
        if (timeLimitRef.current) {
          const extraWords = ' ' + generateWordPassage(25)
          const expandedText = activeText + extraWords
          setText(expandedText)
          textRef.current = expandedText
          setCharStates((prev) => [
            ...prev,
            ...Array(extraWords.length).fill('untouched' as CharacterState),
          ])
        } else {
          // In Words, Quote, or Custom mode, finishing the passage completes the test
          completeTest()
        }
      }
    },
    [completeTest, reset, startTimer]
  )

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      stopTimer()
    }
  }, [stopTimer])

  // Compute live statistics
  const effectiveElapsed = Math.max(1, elapsedSeconds)
  const currentWpm = useMemo(
    () => calculateWpm(correctChars, effectiveElapsed),
    [correctChars, effectiveElapsed]
  )
  const currentRawWpm = useMemo(
    () => calculateRawWpm(totalTypedChars, effectiveElapsed),
    [totalTypedChars, effectiveElapsed]
  )
  const currentAccuracy = useMemo(
    () => calculateAccuracy(correctChars, totalTypedChars),
    [correctChars, totalTypedChars]
  )

  const stats: TypingStats = useMemo(
    () => ({
      wpm: status === 'idle' ? 0 : currentWpm,
      rawWpm: status === 'idle' ? 0 : currentRawWpm,
      accuracy: currentAccuracy,
      correctChars,
      incorrectChars,
      totalTypedChars,
      elapsedSeconds,
      mistakes,
      completedWords: wordStats.completedWords,
      correctWords: wordStats.correctWords,
      incorrectWords: wordStats.incorrectWords,
      totalWords: wordStats.totalWords,
    }),
    [
      status,
      currentWpm,
      currentRawWpm,
      currentAccuracy,
      correctChars,
      incorrectChars,
      totalTypedChars,
      elapsedSeconds,
      mistakes,
      wordStats,
    ]
  )

  const timeRemaining = useMemo(() => {
    if (!timeLimit) return null
    return Math.max(0, timeLimit - elapsedSeconds)
  }, [timeLimit, elapsedSeconds])

  const handleKeyUp = useCallback((e: React.KeyboardEvent | KeyboardEvent) => {
    if (e.key === 'Tab') {
      tabPressedRef.current = false
    }
  }, [])

  return {
    status,
    text,
    currentIndex,
    charStates,
    stats,
    wordStats,
    words,
    wpmHistory,
    timeRemaining,
    elapsedSeconds,
    inputRef,
    containerRef,
    focusInput,
    reset,
    handleKeyDown,
    handleKeyUp,
  }
}
