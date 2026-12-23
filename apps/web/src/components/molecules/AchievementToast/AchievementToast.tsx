import React, { useEffect, useState } from 'react';
import {
  Terminal,
  GitBranch,
  Search,
  Flame,
  Award,
  Zap,
  Layers,
  Sparkles,
  Database,
  Wrench,
  ShieldCheck,
  Gauge,
  Trophy,
  X,
  ArrowRight,
} from 'lucide-react';
import { NewlyUnlockedAchievement } from '@/types';
import { cn } from '@/lib/utils';

export interface AchievementToastProps {
  achievement: NewlyUnlockedAchievement | null;
  remainingCount?: number;
  isSuppressed?: boolean;
  autoDismissMs?: number;
  onDismiss: () => void;
  onViewAchievements: () => void;
  className?: string;
}

const ICON_MAP: Record<string, React.ElementType> = {
  Terminal,
  GitBranch,
  Search,
  Flame,
  Award,
  Zap,
  Layers,
  Sparkles,
  Database,
  Wrench,
  ShieldCheck,
  Gauge,
  Trophy,
};

/**
 * Notificación no invasiva (toast en cola) para logros recién desbloqueados.
 * Estética Terminal Glow Minimal:
 * - desktop: esquina inferior derecha
 * - mobile: parte superior centrada (evita cubrir la barra inferior de ejecución)
 */
export const AchievementToast: React.FC<AchievementToastProps> = ({
  achievement,
  remainingCount = 0,
  isSuppressed = false,
  autoDismissMs = 4500,
  onDismiss,
  onViewAchievements,
  className,
}) => {
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    setIsPaused(false);
  }, [achievement?.id]);

  useEffect(() => {
    if (!achievement || isSuppressed || isPaused) return;
    const timer = window.setTimeout(() => {
      onDismiss();
    }, autoDismissMs);
    return () => window.clearTimeout(timer);
  }, [achievement, isSuppressed, isPaused, autoDismissMs, onDismiss]);

  if (!achievement || isSuppressed) return null;

  const IconComponent = ICON_MAP[achievement.icon] || Award;
  const iconToneClass =
    achievement.category === 'habilidad'
      ? 'bg-primary/15 text-primary dark:text-primary-light border-primary/35'
      : achievement.category === 'constancia'
        ? 'bg-amber-streak/15 text-amber-streak border-amber-streak/35'
        : 'bg-cyan-accent/15 text-cyan-600 dark:text-cyan-accent border-cyan-accent/35';

  return (
    <div
      role="status"
      aria-live="polite"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className={cn(
        'fixed z-[60] top-16 left-4 right-4 sm:top-auto sm:left-auto sm:bottom-5 sm:right-5 sm:w-[360px]',
        'rounded-xl bg-surface-card/95 backdrop-blur-md border border-emerald/40 shadow-glow-emerald p-3.5',
        'qurio-toast-enter',
        className
      )}
    >
      <div className="flex items-start gap-3">
        <div
          className={cn(
            'w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border',
            iconToneClass
          )}
        >
          <IconComponent className="w-5 h-5" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center flex-wrap gap-1.5 mb-1">
            <span className="text-[10px] font-mono font-bold tracking-wider uppercase text-emerald">
              LOGRO DESBLOQUEADO
            </span>
            <span className="text-[10px] font-mono font-bold text-amber-streak bg-amber-streak/10 px-1.5 py-0.5 rounded border border-amber-streak/25">
              +{achievement.xp_reward} XP
            </span>
            {remainingCount > 0 && (
              <span className="text-[10px] font-mono text-content-muted bg-surface-dim px-1.5 py-0.5 rounded border border-border-subtle/50">
                +{remainingCount} más
              </span>
            )}
          </div>

          <h4 className="text-sm font-bold text-content-primary leading-snug truncate">
            {achievement.title}
          </h4>
          <p className="text-[11px] text-content-secondary leading-snug mt-0.5 line-clamp-2">
            {achievement.description}
          </p>

          <button
            type="button"
            onClick={onViewAchievements}
            className="mt-2 inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-cyan-600 dark:text-cyan-accent hover:underline focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-accent rounded"
          >
            <span>Ver logros</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Cerrar notificación de logro"
          className="p-1 rounded-md text-content-muted hover:text-content-primary hover:bg-surface-dim transition-colors shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
