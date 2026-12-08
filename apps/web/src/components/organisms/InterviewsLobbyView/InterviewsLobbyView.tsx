import React from 'react';
import { Lock, Play, ShieldCheck, Timer } from 'lucide-react';
import { Button } from '@/components/atoms/Button/Button';
import { Skeleton } from '@/components/atoms';
import { InterviewTemplateCard } from '@/components/molecules/InterviewTemplateCard/InterviewTemplateCard';
import { InterviewHistoryTable } from '@/components/molecules/InterviewHistoryTable/InterviewHistoryTable';
import { InterviewSessionSummary, InterviewTemplateSummary } from '@/types';

export interface InterviewsLobbyViewProps {
  isAuthenticated: boolean;
  templates: InterviewTemplateSummary[];
  sessions: InterviewSessionSummary[];
  isLoading?: boolean;
  isStarting?: boolean;
  error?: string | null;
  onStartTemplate: (templateId: string) => void;
  onOpenSession: (sessionId: string) => void;
  onOpenAuth: () => void;
}

export const InterviewsLobbyView: React.FC<InterviewsLobbyViewProps> = ({
  isAuthenticated,
  templates,
  sessions,
  isLoading = false,
  isStarting = false,
  error,
  onStartTemplate,
  onOpenSession,
  onOpenAuth,
}) => {
  const activeSession = sessions.find((s) => s.status === 'in_progress');

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-border-subtle/70 bg-surface-card/70 p-8 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
          <Lock className="h-6 w-6" />
        </div>
        <h2 className="font-sans text-xl font-bold text-content-primary">
          Simulacros de Entrevistas Técnicas SQL
        </h2>
        <p className="text-sm leading-relaxed text-content-muted">
          Inicia sesión para desbloquear simulacros cronometrados sobre un esquema SaaS B2B desconocido,
          sin pistas ni ayudas, con reloj en servidor e historial de reportes post-mortem.
        </p>
        <div className="pt-2">
          <Button variant="primary" onClick={onOpenAuth}>
            Iniciar sesión para comenzar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-accent/30 bg-cyan-accent/10 px-3 py-1 text-[11px] font-mono text-cyan-accent">
            <Timer className="h-3.5 w-3.5" />
            <span>Simulador Cronometrado • Esquema interview_saas</span>
          </div>
          <h1 className="mt-3 font-sans text-2xl font-bold tracking-tight text-content-primary">
            Entrevistas Técnicas SQL
          </h1>
          <p className="mt-1 text-sm text-content-muted">
            3 retos por sesión en PostgreSQL 16 Sandbox, sin pistas ni acceso al glosario. Al aprobar los 3 retos la sesión cierra automáticamente.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-content-muted">
          <ShieldCheck className="h-4 w-4 text-emerald" />
          <span>Evaluación semántica determinista</span>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-error/40 bg-error/10 px-4 py-3 text-xs text-error"
        >
          {error}
        </div>
      )}

      {activeSession && (
        <div className="flex flex-col gap-3 rounded-xl border border-cyan-accent/40 bg-cyan-accent/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-mono uppercase text-cyan-accent">Sesión en curso detectada</p>
            <p className="mt-0.5 text-sm font-semibold text-content-primary">
              {activeSession.template_title} — {activeSession.passed_count}/{activeSession.total_challenges} retos aprobados
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => onOpenSession(activeSession.id)}
            leftIcon={<Play className="w-3.5 h-3.5 fill-current" />}
          >
            Reanudar entrevista
          </Button>
        </div>
      )}

      <section aria-label="Simulacros disponibles" className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {isLoading && templates.length === 0 ? (
          <div role="status" className="col-span-full grid grid-cols-1 gap-5 md:grid-cols-3">
            <span className="sr-only">Cargando simulacros...</span>
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-border-subtle/60 bg-surface-card p-5"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <Skeleton variant="rect" className="h-5 w-20 rounded-full" />
                    <Skeleton variant="text" className="w-16" />
                  </div>
                  <Skeleton variant="text" className="h-5 w-3/4" />
                  <Skeleton variant="text" className="w-full" />
                  <Skeleton variant="text" className="w-5/6" />
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-border-subtle/40">
                  <Skeleton variant="text" className="w-24" />
                  <Skeleton variant="rect" className="h-9 w-28" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          templates.map((tpl) => (
            <InterviewTemplateCard
              key={tpl.id}
              template={tpl}
              hasActiveSession={activeSession?.template_id === tpl.id}
              isStarting={isStarting}
              onStart={onStartTemplate}
            />
          ))
        )}
      </section>

      <section aria-label="Historial de simulacros" className="space-y-3">
        <h2 className="font-sans text-base font-semibold text-content-primary">
          Historial de simulacros
        </h2>
        <InterviewHistoryTable sessions={sessions} onOpenSession={onOpenSession} />
      </section>
    </div>
  );
};
