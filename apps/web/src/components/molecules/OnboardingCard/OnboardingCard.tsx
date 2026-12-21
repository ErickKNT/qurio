import React from 'react';
import { BookOpen, Briefcase, Compass, X, ArrowRight } from 'lucide-react';

export interface OnboardingCardProps {
  isAuthenticated: boolean;
  onStartFromZero: () => void;
  onExploreIntermediate: () => void;
  onStartInterviews: () => void;
  onDismiss: () => void;
  onStartTour?: () => void;
}

export const OnboardingCard: React.FC<OnboardingCardProps> = ({
  isAuthenticated,
  onStartFromZero,
  onExploreIntermediate,
  onStartInterviews,
  onDismiss,
  onStartTour,
}) => {
  const paths = [
    {
      id: 'zero',
      title: 'Desde cero',
      description: 'Empieza con SELECT, WHERE y tus primeras consultas en PostgreSQL.',
      cta: 'Ir al Reto #1',
      icon: BookOpen,
      accent: 'text-emerald bg-emerald/10 border-emerald/25',
      onClick: onStartFromZero,
    },
    {
      id: 'intermediate',
      title: 'Ya sé lo básico',
      description: 'Explora rutas de JOINs, agregaciones, CTEs y manipulación DML/DDL.',
      cta: 'Explorar temario',
      icon: Compass,
      accent: 'text-cyan-accent bg-cyan-accent/10 border-cyan-accent/25',
      onClick: onExploreIntermediate,
    },
    {
      id: 'interview',
      title: 'Preparo entrevista técnica',
      description: isAuthenticated
        ? 'Practica con simulacros cronometrados sobre datos reales SaaS B2B.'
        : 'Conoce los simulacros cronometrados sobre datos reales SaaS B2B.',
      cta: 'Ver simulacros',
      icon: Briefcase,
      accent: 'text-amber-streak bg-amber-streak/10 border-amber-streak/25',
      onClick: onStartInterviews,
    },
  ];

  return (
    <section
      aria-labelledby="onboarding-card-title"
      className="rounded-2xl bg-surface/80 border border-border-subtle/80 p-5 flex flex-col gap-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-accent font-semibold">
            Inicio rápido
          </span>
          <h2 id="onboarding-card-title" className="text-sm sm:text-base font-bold text-content-primary">
            ¿Por dónde quieres empezar?
          </h2>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {onStartTour && (
            <button
              type="button"
              onClick={onStartTour}
              aria-label="Ver recorrido"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-medium text-primary bg-primary/10 hover:bg-primary/15 border border-primary/25 transition-colors"
            >
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span>Ver recorrido</span>
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Ocultar guía de inicio"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-content-muted hover:text-content-primary hover:bg-surface-card transition-colors shrink-0"
          >
            <span className="hidden sm:inline">Ocultar</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {paths.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className="group text-left p-4 rounded-xl bg-surface-card border border-border-subtle/70 hover:border-primary/40 transition-colors flex flex-col justify-between gap-3"
            >
              <div className="flex flex-col gap-2.5">
                <div className={`w-8 h-8 rounded-lg border flex items-center justify-center ${item.accent}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="text-sm font-semibold text-content-primary">{item.title}</h3>
                  <p className="text-xs text-content-secondary leading-relaxed">{item.description}</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-primary group-hover:translate-x-0.5 transition-transform">
                <span>{item.cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
