import React, { useEffect, useState } from 'react';
import { ChevronRight, CheckCircle2, Circle, ArrowRight, BookOpen, Lock } from 'lucide-react';
import { Module, Exercise } from '@/types';
import { Badge, Button } from '@/components/atoms';
import { cn } from '@/lib/utils';
import { formatSqlProse } from '@/lib/format';

export interface ModuleAccordionProps {
  module: Module;
  moduleIndex: number;
  exercises: Exercise[];
  completedExerciseIds?: Set<string>;
  onSelectExercise: (exercise: Exercise) => void;
  onOpenGuide?: (moduleId: string) => void;
  isGuideRead?: boolean;
  defaultOpen?: boolean;
  isGuest?: boolean;
  guestTrialExerciseIds?: Set<string>;
  className?: string;
}

export const ModuleAccordion: React.FC<ModuleAccordionProps> = ({
  module,
  moduleIndex,
  exercises,
  completedExerciseIds,
  onSelectExercise,
  onOpenGuide,
  isGuideRead = false,
  defaultOpen = false,
  isGuest = false,
  guestTrialExerciseIds,
  className,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  useEffect(() => {
    setIsOpen(defaultOpen);
  }, [defaultOpen]);

  const isExerciseDone = (ex: Exercise) => {
    if (completedExerciseIds) {
      return completedExerciseIds.has(ex.id);
    }
    return Boolean(ex.is_completed);
  };

  const totalExercises = exercises.length || module.exercises_count || 0;
  const completedExercises = exercises.filter(isExerciseDone).length;
  const isModuleFinished = totalExercises > 0 && completedExercises >= totalExercises;

  return (
    <div
      className={cn(
        'flex flex-col rounded-xl border transition-all duration-200 overflow-hidden',
        isOpen
          ? 'bg-surface/80 border-border-subtle/80 shadow-md'
          : 'bg-surface/40 hover:bg-surface/60 border-border-subtle/40',
        className
      )}
    >
      {/* Header */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between p-4 cursor-pointer select-none gap-4"
      >
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'w-7 h-7 rounded-lg flex items-center justify-center font-mono text-xs font-bold shrink-0 transition-colors',
              isModuleFinished
                ? 'bg-emerald/15 text-emerald border border-emerald/30'
                : 'bg-surface-dim text-content-secondary border border-border-subtle/50'
            )}
          >
            {moduleIndex + 1}
          </div>

          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-bold text-content-primary">
                {module.title}
              </h4>
              {isModuleFinished && (
                <Badge variant="emerald" dot size="sm">
                  Listo
                </Badge>
              )}
            </div>
            <p
              className={cn(
                'text-xs text-content-secondary mt-0.5 leading-relaxed',
                !isOpen && 'line-clamp-1'
              )}
            >
              {module.description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-4 shrink-0 font-mono text-xs text-content-muted">
          {onOpenGuide && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenGuide(module.id);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-primary/10 hover:bg-primary/20 border border-primary/25 text-[10px] text-primary-light font-semibold transition-colors"
              title="Leer guía teórica y diagrama visual del módulo"
            >
              <BookOpen className="w-3 h-3" />
              <span className="hidden sm:inline">Guía</span>
            </button>
          )}
          <span>
            {completedExercises}/{totalExercises} retos
          </span>
          <button className="p-1 text-content-muted hover:text-content-primary transition-colors">
            <ChevronRight
              className={cn('w-4 h-4 transition-transform duration-200', isOpen && 'rotate-90')}
              style={{ transitionTimingFunction: 'var(--ease-out)' }}
            />
          </button>
        </div>
      </div>

      {/* Expanded Exercises List */}
      {isOpen && (
        <div className="qurio-accordion-enter">
          <div className="overflow-hidden flex flex-col border-t border-border-subtle/40 bg-surface-dim/40 divide-y divide-border-subtle/30">
          {onOpenGuide && (
            <button
              type="button"
              onClick={() => onOpenGuide(module.id)}
              className={cn(
                'flex flex-col sm:flex-row sm:items-center justify-between py-3 px-3.5 sm:px-5 text-left transition-colors group gap-2 sm:gap-3',
                isGuideRead
                  ? 'bg-emerald/[0.04] hover:bg-emerald/[0.08]'
                  : 'bg-primary/[0.07] hover:bg-primary/[0.12]'
              )}
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div
                  className={cn(
                    'w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border',
                    isGuideRead
                      ? 'bg-emerald/15 border-emerald/30 text-emerald'
                      : 'bg-primary/15 border-primary/30 text-primary-light'
                  )}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                </div>
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs sm:text-sm font-semibold text-content-primary">
                      Lección teórica: {module.title}
                    </span>
                    <Badge variant={isGuideRead ? 'emerald' : 'cyan'} size="sm">
                      ~2 min
                    </Badge>
                  </div>
                  <span className="text-[11px] text-content-secondary">
                    Diagrama visual, ejemplos resueltos y errores frecuentes
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 pl-10 sm:pl-0">
                {isGuideRead ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-emerald">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Leída</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-primary-light group-hover:translate-x-0.5 transition-transform">
                    <span>Recomendado antes de empezar</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                )}
              </div>
            </button>
          )}
          {exercises.length === 0 ? (
            <div className="p-4 text-xs font-mono text-content-muted text-center">
              No hay ejercicios disponibles en este módulo aún.
            </div>
          ) : (
            exercises.map((exercise, idx) => {
              const isDone = isExerciseDone(exercise);
              const isLockedForGuest = Boolean(
                isGuest && guestTrialExerciseIds && !guestTrialExerciseIds.has(exercise.id)
              );
              return (
                <div
                  key={exercise.id}
                  onClick={() => onSelectExercise(exercise)}
                  className={cn(
                    'flex flex-col sm:flex-row sm:items-center justify-between py-3 px-3.5 sm:px-5 hover:bg-surface/50 cursor-pointer transition-colors group gap-2 sm:gap-3',
                    isLockedForGuest && 'opacity-75'
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="shrink-0">
                      {isDone ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald shrink-0" />
                      ) : isLockedForGuest ? (
                        <Lock className="w-4 h-4 text-amber-streak/80 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-content-muted group-hover:text-cyan-accent transition-colors shrink-0" />
                      )}
                    </div>

                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-medium text-content-primary group-hover:text-cyan-accent transition-colors truncate">
                        {idx + 1}. {exercise.title}
                      </span>
                      <span className="text-[11px] font-sans text-content-muted line-clamp-1">
                        {formatSqlProse(exercise.prompt)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3 pl-7 sm:pl-0 flex-wrap sm:flex-nowrap shrink-0 whitespace-nowrap">
                    {isGuest && !isLockedForGuest && !isDone && (
                      <Badge variant="emerald" size="sm">
                        Gratis
                      </Badge>
                    )}
                    <Badge variant="mono" size="sm">
                      {exercise.difficulty}
                    </Badge>
                    <span className="text-xs font-mono font-bold text-cyan-accent">
                      +{exercise.xp_reward} XP
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      rightIcon={<ArrowRight className="w-3.5 h-3.5 shrink-0" />}
                      className="text-xs py-1 px-2.5 opacity-80 group-hover:opacity-100 whitespace-nowrap shrink-0"
                    >
                      {isDone ? 'Repasar' : isLockedForGuest ? 'Requiere cuenta' : 'Resolver'}
                    </Button>
                  </div>
                </div>
              );
            })
          )}
          </div>
        </div>
      )}
    </div>
  );
};
