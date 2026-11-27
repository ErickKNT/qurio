import React from 'react';
import { CheckCircle2, Circle, AlertCircle } from 'lucide-react';
import { InterviewChallengePublic } from '@/types';
import { cn } from '@/lib/utils';

export interface InterviewChallengeStepperProps {
  challenges: InterviewChallengePublic[];
  activeIndex: number;
  onSelect: (index: number) => void;
}

export const InterviewChallengeStepper: React.FC<InterviewChallengeStepperProps> = ({
  challenges,
  activeIndex,
  onSelect,
}) => {
  return (
    <nav aria-label="Retos de la entrevista" className="flex items-center gap-1.5">
      {challenges.map((ch, idx) => {
        const isActive = idx === activeIndex;
        const hasFailures = !ch.passed && ch.failed_attempts > 0;
        return (
          <button
            key={ch.id}
            type="button"
            onClick={() => onSelect(idx)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-mono transition-colors',
              isActive
                ? 'border-primary/60 bg-primary/15 text-content-primary font-semibold'
                : 'border-border-subtle/60 bg-surface-card/60 text-content-muted hover:text-content-primary hover:border-border-subtle'
            )}
          >
            {ch.passed ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald shrink-0" />
            ) : hasFailures ? (
              <AlertCircle className="w-3.5 h-3.5 text-amber shrink-0" />
            ) : (
              <Circle className="w-3.5 h-3.5 text-content-muted/60 shrink-0" />
            )}
            <span>Reto {ch.order}</span>
          </button>
        );
      })}
    </nav>
  );
};
