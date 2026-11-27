import React from 'react';
import { Timer } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface InterviewTimerBadgeProps {
  remainingSeconds: number;
  className?: string;
}

export function formatTimerSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const InterviewTimerBadge: React.FC<InterviewTimerBadgeProps> = ({
  remainingSeconds,
  className,
}) => {
  const isCritical = remainingSeconds <= 60;
  const isWarning = !isCritical && remainingSeconds <= 300;

  return (
    <div
      aria-label="Tiempo restante"
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold tabular-nums transition-colors',
        isCritical
          ? 'border-error/40 bg-error/10 text-error'
          : isWarning
            ? 'border-amber/40 bg-amber/10 text-amber'
            : 'border-border-subtle bg-surface-card text-content-primary',
        className
      )}
    >
      <Timer className="w-3.5 h-3.5 shrink-0" />
      <span>{formatTimerSeconds(remainingSeconds)}</span>
    </div>
  );
};
