import React from 'react';
import { Clock, Play, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge/Badge';
import { Button } from '@/components/atoms/Button/Button';
import { InterviewTemplateSummary } from '@/types';

export interface InterviewTemplateCardProps {
  template: InterviewTemplateSummary;
  hasActiveSession?: boolean;
  isStarting?: boolean;
  onStart: (templateId: string) => void;
}

const SENIORITY_VARIANT: Record<InterviewTemplateSummary['seniority'], 'emerald' | 'cyan' | 'amber'> = {
  Junior: 'emerald',
  Mid: 'cyan',
  Senior: 'amber',
};

export const InterviewTemplateCard: React.FC<InterviewTemplateCardProps> = ({
  template,
  hasActiveSession = false,
  isStarting = false,
  onStart,
}) => {
  return (
    <article className="flex flex-col justify-between rounded-xl border border-border-subtle/70 bg-surface-card/70 p-5 transition-colors hover:border-primary/40">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Badge variant={SENIORITY_VARIANT[template.seniority]}>{template.seniority}</Badge>
          <span className="inline-flex items-center gap-1.5 text-xs font-mono text-content-muted">
            <Clock className="w-3.5 h-3.5 text-cyan-accent" />
            {template.duration_minutes} min • {template.challenge_count} retos
            {template.pool_size && template.pool_size > template.challenge_count
              ? ` (banco de ${template.pool_size})`
              : ''}
          </span>
        </div>

        <div>
          <h3 className="font-sans text-base font-semibold text-content-primary">{template.title}</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-content-muted">{template.description}</p>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {template.skills.map((skill) => (
            <span
              key={skill}
              className="rounded-md border border-border-subtle/60 bg-surface-dim/80 px-2 py-0.5 text-[11px] font-mono text-content-muted"
            >
              {skill}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-border-subtle/40">
        <Button
          variant={hasActiveSession ? 'secondary' : 'primary'}
          size="sm"
          isLoading={isStarting}
          onClick={() => onStart(template.id)}
          leftIcon={hasActiveSession ? <RotateCcw className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
          className="w-full"
        >
          {hasActiveSession ? 'Reanudar sesión activa' : 'Iniciar simulacro'}
        </Button>
      </div>
    </article>
  );
};
