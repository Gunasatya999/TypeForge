import { useState, useCallback, useEffect } from 'react'
import type { SoundSettings } from '../types/typing'
import { soundService, DEFAULT_SOUND_SETTINGS } from '../services/soundService'

const STORAGE_KEY = 'typeforge_sound_settings'

function loadSavedSoundSettings(): SoundSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_SOUND_SETTINGS
    const parsed = JSON.parse(raw)
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULT_SOUND_SETTINGS.enabled,
      volume: typeof parsed.volume === 'number' ? Math.max(0, Math.min(1, parsed.volume)) : DEFAULT_SOUND_SETTINGS.volume,
      errorSound: typeof parsed.errorSound === 'boolean' ? parsed.errorSound : DEFAULT_SOUND_SETTINGS.errorSound,
      completionSound: typeof parsed.completionSound === 'boolean' ? parsed.completionSound : DEFAULT_SOUND_SETTINGS.completionSound,
    }
  } catch {
    return DEFAULT_SOUND_SETTINGS
  }
}

export function useTypingSounds() {
  const [settings, setSettings] = useState<SoundSettings>(() => loadSavedSoundSettings())

  // Persist settings changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
    } catch {
      // Ignore storage errors
    }
  }, [settings])

  const unlockAudio = useCallback(() => {
    soundService.unlockAudioContext()
  }, [])

  const updateSettings = useCallback((updates: Partial<SoundSettings>) => {
    soundService.unlockAudioContext()
    setSettings((prev) => ({
      ...prev,
      ...updates,
    }))
  }, [])

  const toggleSound = useCallback(() => {
    soundService.unlockAudioContext()
    setSettings((prev) => ({
      ...prev,
      enabled: !prev.enabled,
    }))
  }, [])

  const playKeystroke = useCallback(
    (key: string, isCorrect: boolean) => {
      soundService.unlockAudioContext()
      if (key === 'Backspace') {
        soundService.playBackspaceSound(settings)
      } else if (key === ' ') {
        if (!isCorrect) {
          soundService.playErrorSound(settings)
        } else {
          soundService.playSpaceSound(settings)
        }
      } else if (!isCorrect) {
        soundService.playErrorSound(settings)
      } else {
        soundService.playKeySound(settings)
      }
    },
    [settings]
  )

  const playCompletion = useCallback(() => {
    soundService.unlockAudioContext()
    soundService.playCompletionSound(settings)
  }, [settings])

  return {
    settings,
    updateSettings,
    toggleSound,
    unlockAudio,
    playKeystroke,
    playCompletion,
  }
}
