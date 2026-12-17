import React from 'react'
import { Zap, Target, Clock, Code2, ArrowRight, Play } from 'lucide-react'
import { Card, Button, Badge, Heading } from '../ui'
import type { CoachRecommendation, CoachRecommendationType } from '../../types/coach'

interface CoachRecommendationsListProps {
  recommendations: CoachRecommendation[]
  onStartExercise: (recommendation: CoachRecommendation) => void
}

const TYPE_METADATA: Record<
  CoachRecommendationType,
  { label: string; icon: React.ComponentType<{ className?: string }>; badgeVariant: 'cyan' | 'forge' | 'success' | 'outline' }
> = {
  accuracy: { label: 'Accuracy', icon: Target, badgeVariant: 'success' },
  speed: { label: 'Speed', icon: Zap, badgeVariant: 'forge' },
  endurance: { label: 'Endurance', icon: Clock, badgeVariant: 'cyan' },
  vocabulary: { label: 'Technical Vocabulary', icon: Code2, badgeVariant: 'outline' },
}

export const CoachRecommendationsList: React.FC<CoachRecommendationsListProps> = ({
  recommendations,
  onStartExercise,
}) => {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Heading as="h3" className="text-base font-bold text-white flex items-center gap-2">
          <span>Personalized Practice Exercises</span>
        </Heading>
        <span className="text-xs text-slate-500 font-mono">
          {recommendations.length} exercises ready
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {recommendations.map((rec) => {
          const meta = TYPE_METADATA[rec.type] || TYPE_METADATA.speed
          const Icon = meta.icon

          // Subtitle configuration summary
          const configSummary = (() => {
            if (rec.targetMode === 'time') return `${rec.config.timeLimit || 30} Seconds Timed`
            if (rec.targetMode === 'words') return `${rec.config.wordCount || 25} Words Sprint`
            if (rec.targetMode === 'quote') return `Quote (${rec.config.quoteLength || 'medium'})`
            return 'Custom Text'
          })()

          return (
            <Card
              key={rec.id}
              variant="interactive"
              className="p-5 bg-[#0f1420] border-[#1d2638] hover:border-amber-500/40 transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Badge variant={meta.badgeVariant} size="sm">
                    <Icon className="w-3 h-3 mr-1" />
                    {meta.label}
                  </Badge>

                  <span className="text-[11px] font-mono text-slate-400">
                    {configSummary}
                  </span>
                </div>

                <div>
                  <h4 className="text-sm font-bold text-white group-hover:text-amber-400 transition-colors">
                    {rec.title}
                  </h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    {rec.description}
                  </p>
                </div>
              </div>

              {/* Launch Exercise Action Button */}
              <Button
                variant="primary"
                size="sm"
                onClick={() => onStartExercise(rec)}
                leftIcon={<Play className="w-3.5 h-3.5 fill-neutral-950 stroke-neutral-950" />}
                rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                className="w-full mt-2 text-xs font-semibold"
              >
                {rec.actionLabel || 'Start Exercise'}
              </Button>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
