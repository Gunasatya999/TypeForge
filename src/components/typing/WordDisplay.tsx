import React, { useMemo, useRef, useEffect } from 'react'
import type { CharacterState, WordInfo } from '../../types/typing'

export interface WordDisplayProps {
  text: string
  currentIndex: number
  charStates: CharacterState[]
  words: WordInfo[]
  onFocusInput?: () => void
}

interface TextToken {
  type: 'word' | 'space'
  chars: {
    char: string
    index: number
  }[]
}

export const WordDisplay: React.FC<WordDisplayProps> = ({
  text,
  currentIndex,
  charStates,
  onFocusInput,
}) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const activeCharRef = useRef<HTMLSpanElement>(null)

  // Tokenize text into words and space sequences to ensure words wrap as whole units without breaking mid-word
  const tokens = useMemo<TextToken[]>(() => {
    const result: TextToken[] = []
    let currentType: 'word' | 'space' | null = null
    let currentChars: { char: string; index: number }[] = []

    for (let i = 0; i < text.length; i++) {
      const char = text[i]
      const isWhitespace = char === ' ' || char === '\t' || char === '\n'
      const type: 'word' | 'space' = isWhitespace ? 'space' : 'word'

      if (type !== currentType) {
        if (currentType !== null && currentChars.length > 0) {
          result.push({ type: currentType, chars: currentChars })
        }
        currentType = type
        currentChars = [{ char, index: i }]
      } else {
        currentChars.push({ char, index: i })
      }
    }

    if (currentChars.length > 0 && currentType !== null) {
      result.push({ type: currentType, chars: currentChars })
    }

    return result
  }, [text])

  // Auto-scroll logic: Keep the active typing line visible without scrolling the browser window
  useEffect(() => {
    if (!containerRef.current) return

    // If at the beginning, immediately snap to top
    if (currentIndex === 0) {
      containerRef.current.scrollTo({ top: 0, behavior: 'instant' })
      return
    }

    const activeEl = activeCharRef.current
    const container = containerRef.current

    if (activeEl) {
      const charTop = activeEl.offsetTop - container.offsetTop
      const visibleHeight = container.clientHeight
      const currentScroll = container.scrollTop

      // If active character is on the 3rd line or beyond, scroll so the active line stays centered
      if (charTop > currentScroll + visibleHeight * 0.55) {
        const targetScroll = charTop - visibleHeight * 0.35
        container.scrollTo({
          top: targetScroll,
          behavior: 'smooth',
        })
      } else if (charTop < currentScroll) {
        // User backspaced to previous line
        container.scrollTo({
          top: Math.max(0, charTop - 10),
          behavior: 'smooth',
        })
      }
    }
  }, [currentIndex])

  return (
    <div
      ref={containerRef}
      onClick={onFocusInput}
      tabIndex={-1}
      role="textbox"
      aria-label="Typing test text passage"
      aria-multiline="true"
      className="h-[136px] sm:h-[154px] md:h-[172px] overflow-hidden relative font-mono text-lg sm:text-xl md:text-2xl leading-[1.75] tracking-wide select-none cursor-text whitespace-pre-wrap break-words outline-none"
    >
      {tokens.map((token, tokenIdx) => {
        if (token.type === 'word') {
          return (
            <span
              key={`token-${tokenIdx}`}
              className="inline-block whitespace-nowrap align-top"
            >
              {token.chars.map(({ char, index }) => {
                const state = charStates[index]
                const isCurrent = index === currentIndex

                return (
                  <span
                    key={`c-${index}`}
                    ref={isCurrent ? activeCharRef : undefined}
                    className={`relative inline-block font-mono transition-colors duration-75 ${
                      state === 'correct'
                        ? 'text-slate-100 font-medium'
                        : state === 'incorrect'
                        ? 'text-rose-400 bg-rose-500/20 rounded-xs'
                        : isCurrent
                        ? 'text-slate-200'
                        : 'text-[#475569]'
                    }`}
                  >
                    {/* Blinking amber caret aligned vertically with character */}
                    {isCurrent && (
                      <span
                        className="absolute -left-[1px] top-[10%] bottom-[10%] w-[2.5px] bg-amber-400 rounded-full animate-typing-caret z-10 pointer-events-none"
                        aria-hidden="true"
                      />
                    )}
                    {char}
                  </span>
                )
              })}
            </span>
          )
        }

        // Whitespace token (one or more spaces)
        return (
          <span
            key={`token-${tokenIdx}`}
            className="inline-block align-top"
          >
            {token.chars.map(({ index }) => {
              const state = charStates[index]
              const isCurrent = index === currentIndex
              const isIncorrect = state === 'incorrect'

              return (
                <span
                  key={`c-${index}`}
                  ref={isCurrent ? activeCharRef : undefined}
                  className={`relative inline-block font-mono text-center min-w-[0.55em] transition-colors duration-75 ${
                    state === 'correct'
                      ? 'text-slate-400'
                      : isIncorrect
                      ? 'bg-rose-500/30 text-rose-400 rounded-xs'
                      : 'text-[#475569]'
                  }`}
                  style={{ width: '0.6em' }}
                >
                  {/* Blinking amber caret on current space */}
                  {isCurrent && (
                    <span
                      className="absolute -left-[1px] top-[10%] bottom-[10%] w-[2.5px] bg-amber-400 rounded-full animate-typing-caret z-10 pointer-events-none"
                      aria-hidden="true"
                    />
                  )}
                  {/* If incorrect, display visible open-box symbol so the typo on the space is clear */}
                  {isIncorrect ? '␣' : '\u00A0'}
                </span>
              )
            })}
          </span>
        )
      })}

      {/* Trailing caret if user is at the exact end of text */}
      {currentIndex >= text.length && (
        <span
          className="relative inline-block"
          ref={activeCharRef}
        >
          <span
            className="absolute -left-[1px] top-[10%] bottom-[10%] w-[2.5px] bg-amber-400 rounded-full animate-typing-caret z-10"
            aria-hidden="true"
          />
        </span>
      )}
    </div>
  )
}
