import React from 'react';
import { Eye, Play } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge/Badge';
import { Button } from '@/components/atoms/Button/Button';
import { InterviewSessionSummary } from '@/types';

export interface InterviewHistoryTableProps {
  sessions: InterviewSessionSummary[];
  onOpenSession: (sessionId: string) => void;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

export const InterviewHistoryTable: React.FC<InterviewHistoryTableProps> = ({
  sessions,
  onOpenSession,
}) => {
  if (sessions.length === 0) {
    return (
      <div className="rounded-xl border border-border-subtle/60 bg-surface-card/40 p-6 text-center text-xs text-content-muted">
        Aún no has realizado simulacros de entrevista. Elige un nivel arriba para comenzar.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border-subtle/70 bg-surface-card/50">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-border-subtle/60 bg-surface-dim/70 font-mono text-[11px] uppercase text-content-muted">
          <tr>
            <th className="px-4 py-3">Simulacro</th>
            <th className="px-4 py-3">Estado</th>
            <th className="px-4 py-3">Calificación</th>
            <th className="px-4 py-3">Tiempo</th>
            <th className="px-4 py-3">Fecha</th>
            <th className="px-4 py-3 text-right">Acción</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border-subtle/40">
          {sessions.map((s) => {
            const isInProgress = s.status === 'in_progress';
            const statusBadge =
              s.status === 'completed'
                ? { variant: 'emerald' as const, label: 'Completada' }
                : s.status === 'expired'
                  ? { variant: 'error' as const, label: 'Expirada' }
                  : { variant: 'cyan' as const, label: 'En curso' };

            return (
              <tr key={s.id} className="hover:bg-surface-dim/40 transition-colors">
                <td className="px-4 py-3 font-medium text-content-primary">
                  {s.template_title}
                </td>
                <td className="px-4 py-3">
                  <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
                </td>
                <td className="px-4 py-3 font-mono text-content-primary">
                  {s.score}/100 ({s.passed_count}/{s.total_challenges})
                </td>
                <td className="px-4 py-3 font-mono text-content-muted">
                  {formatDuration(s.elapsed_seconds)}
                </td>
                <td className="px-4 py-3 font-mono text-content-muted">
                  {new Date(s.started_at).toLocaleDateString('es-ES', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </td>
                <td className="px-4 py-3 text-right">
                  <Button
                    variant={isInProgress ? 'primary' : 'ghost'}
                    size="sm"
                    onClick={() => onOpenSession(s.id)}
                    leftIcon={isInProgress ? <Play className="w-3 h-3 fill-current" /> : <Eye className="w-3.5 h-3.5" />}
                  >
                    {isInProgress ? 'Reanudar' : 'Ver reporte'}
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
