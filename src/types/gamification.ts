export type AchievementId =
  | 'first_test'
  | 'speed_starter'
  | 'speed_builder'
  | 'speed_master'
  | 'speed_legend'
  | 'precision'
  | 'practice_habit'
  | 'typing_marathon'
  | 'seven_day_streak'
  | 'thirty_day_streak'

export type AchievementCategory = 'speed' | 'accuracy' | 'volume' | 'streak'

export interface AchievementDefinition {
  id: AchievementId
  name: string
  description: string
  icon: string
  category: AchievementCategory
  threshold: number
  thresholdUnit: string
}

export interface UserAchievementState extends AchievementDefinition {
  unlocked: boolean
  unlockedAt: string | null
  progress: number
}

export interface StreakData {
  currentStreak: number
  longestStreak: number
  lastActiveDate: string | null
}

export interface XpData {
  totalXp: number
  currentLevel: number
  xpInCurrentLevel: number
  xpToNextLevel: number
  levelProgressPercent: number
}

export interface GamificationProgress {
  xp: XpData
  streak: StreakData
  achievements: UserAchievementState[]
  unlockedCount: number
  totalCount: number
  isFromCloud: boolean
}

export interface TestXpBreakdown {
  baseXp: number
  accuracyBonus: number
  dailyPracticeBonus: number
  totalXpEarned: number
  newAchievements: AchievementDefinition[]
}
