import React, { useState } from 'react';
import { ArrowLeft, BookOpen, CheckCircle2, Clock, Eye, EyeOff, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge/Badge';
import { Button } from '@/components/atoms/Button/Button';
import { formatSqlProse } from '@/lib/format';
import { InterviewSessionDetail } from '@/types';

export interface InterviewPostMortemViewProps {
  session: InterviewSessionDetail;
  onBackToLobby: () => void;
  onRetryTemplate: (templateId: string) => void;
  onSelectTrack?: (trackSlug: string) => void;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

export const InterviewPostMortemView: React.FC<InterviewPostMortemViewProps> = ({
  session,
  onBackToLobby,
  onRetryTemplate,
  onSelectTrack,
}) => {
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const totalFailed = session.challenges.reduce((acc, ch) => acc + ch.failed_attempts, 0);

  const toggleReveal = (challengeId: string) => {
    setRevealedIds((prev) => ({ ...prev, [challengeId]: !prev[challengeId] }));
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={onBackToLobby} leftIcon={<ArrowLeft className="w-4 h-4" />}>
          Volver al lobby
        </Button>
        <Button
          variant="primary"
          size="sm"
          onClick={() => onRetryTemplate(session.template_id)}
          leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
        >
          Repetir simulacro
        </Button>
      </div>

      {/* Resumen Post-Mortem */}
      <section className="rounded-2xl border border-border-subtle/70 bg-surface-card/70 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant={session.status === 'completed' ? 'emerald' : 'error'}>
                {session.status === 'completed' ? 'Completada' : 'Tiempo agotado'}
              </Badge>
              <span className="text-xs font-mono text-content-muted">{session.seniority}</span>
            </div>
            <h1 className="mt-2 font-sans text-xl font-bold text-content-primary">
              Reporte Post-Mortem: {session.template_title}
            </h1>
          </div>
          <div className="text-right">
            <p className="text-xs font-mono uppercase text-content-muted">Calificación</p>
            <p className="font-mono text-3xl font-bold text-content-primary">{session.score}/100</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border-subtle/60 bg-surface-dim/60 p-3.5">
            <p className="text-[11px] font-mono uppercase text-content-muted">Retos aprobados</p>
            <p className="mt-1 font-mono text-lg font-semibold text-content-primary">
              {session.passed_count} / {session.total_challenges}
            </p>
          </div>
          <div className="rounded-xl border border-border-subtle/60 bg-surface-dim/60 p-3.5">
            <p className="text-[11px] font-mono uppercase text-content-muted">Tiempo invertido</p>
            <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-lg font-semibold text-content-primary">
              <Clock className="h-4 w-4 text-cyan-accent" />
              {formatDuration(session.elapsed_seconds)}
            </p>
          </div>
          <div className="rounded-xl border border-border-subtle/60 bg-surface-dim/60 p-3.5">
            <p className="text-[11px] font-mono uppercase text-content-muted">Intentos fallidos</p>
            <p className="mt-1 font-mono text-lg font-semibold text-content-primary">
              {totalFailed}
            </p>
          </div>
        </div>

        {(session.overall_feedback || session.time_feedback) && (
          <div className="space-y-1.5 rounded-xl border border-border-subtle/60 bg-surface-dim/50 p-4 text-xs leading-relaxed text-content-secondary">
            {session.overall_feedback && <p>{session.overall_feedback}</p>}
            {session.time_feedback && <p className="font-mono text-content-muted">{session.time_feedback}</p>}
          </div>
        )}
      </section>

      {/* Desglose por reto con soluciones de referencia */}
      <section className="space-y-4">
        <h2 className="font-sans text-base font-semibold text-content-primary">
          Desglose por reto y soluciones de referencia
        </h2>
        {session.challenges.map((ch) => (
          <article
            key={ch.id}
            className="rounded-xl border border-border-subtle/70 bg-surface-card/60 p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {ch.passed ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 text-error shrink-0" />
                )}
                <h3 className="font-sans text-sm font-semibold text-content-primary">
                  Reto {ch.order}: {ch.title}
                </h3>
              </div>
              <span className="text-xs font-mono text-content-muted">
                {ch.feedback_note || `${ch.failed_attempts} fallo(s)`}
              </span>
            </div>

            {ch.last_sql && (
              <div>
                <p className="text-[11px] font-mono uppercase text-content-muted">Tu última consulta</p>
                <pre className="mt-1 overflow-x-auto rounded-lg border border-border-subtle/50 bg-surface-dim p-3 text-xs font-mono text-content-secondary">
                  {ch.last_sql}
                </pre>
              </div>
            )}

            {ch.quality_notes && ch.quality_notes.length > 0 && (
              <div className="rounded-lg border border-cyan-accent/25 bg-cyan-accent/[0.06] p-3 space-y-1.5">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase text-cyan-accent font-semibold">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Calidad de consulta (AST)</span>
                </p>
                <ul className="space-y-1 text-xs text-content-secondary list-disc list-inside">
                  {ch.quality_notes.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              </div>
            )}

            {(!ch.passed || ch.failed_attempts > 0) && ch.recommended_track_slug && onSelectTrack && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onSelectTrack(ch.recommended_track_slug!)}
                  leftIcon={<BookOpen className="w-3.5 h-3.5 text-primary" />}
                >
                  Repasar: {ch.recommended_module_label || ch.skill_tag}
                </Button>
              </div>
            )}

            {ch.reference_solution && (
              <div className="space-y-2.5 pt-1">
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toggleReveal(ch.id)}
                    leftIcon={revealedIds[ch.id] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  >
                    {revealedIds[ch.id] ? 'Ocultar solución de referencia' : 'Ver solución de referencia'}
                  </Button>
                  {ch.attempts_count === 0 && !revealedIds[ch.id] && (
                    <span className="text-[11px] text-content-muted">
                      Sin intentos registrados — revelar puede arruinar tu próximo intento.
                    </span>
                  )}
                </div>

                {revealedIds[ch.id] && (
                  <div className="space-y-2.5">
                    <div>
                      <p className="text-[11px] font-mono uppercase text-emerald">Solución de referencia</p>
                      <pre className="mt-1 overflow-x-auto rounded-lg border border-emerald/30 bg-surface-dim p-3 text-xs font-mono text-content-primary">
                        {ch.reference_solution}
                      </pre>
                    </div>
                    {ch.explanation && (
                      <p className="text-xs leading-relaxed text-content-muted">
                        {formatSqlProse(ch.explanation)}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </article>
        ))}
      </section>
    </div>
  );
};
