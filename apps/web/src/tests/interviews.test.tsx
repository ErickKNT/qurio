// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { cleanup, render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider } from '@/hooks/useTheme';
import { InterviewsLobbyView } from '@/components/organisms/InterviewsLobbyView/InterviewsLobbyView';
import { InterviewTimerBadge } from '@/components/molecules/InterviewTimerBadge/InterviewTimerBadge';
import { InterviewSessionWorkspace } from '@/components/organisms/InterviewSessionWorkspace/InterviewSessionWorkspace';
import { InterviewPostMortemView } from '@/components/organisms/InterviewPostMortemView/InterviewPostMortemView';
import { InterviewSessionDetail } from '@/types';

const MOCK_SESSION_IN_PROGRESS: InterviewSessionDetail = {
  id: 'sess-1',
  template_id: 'junior-sql',
  template_title: 'SQL Fundamentals & Joins (Junior)',
  seniority: 'Junior',
  status: 'in_progress',
  started_at: '2026-11-27T10:00:00Z',
  expires_at: '2026-11-27T10:30:00Z',
  duration_seconds: 1800,
  elapsed_seconds: 120,
  remaining_seconds: 1680,
  score: 0,
  passed_count: 0,
  total_challenges: 3,
  challenges: [
    {
      id: 'int-jr-01',
      order: 1,
      title: 'Cuentas Enterprise activas sin Account Manager',
      prompt: 'Muestra cuenta_id y nombre_empresa.',
      skill_tag: 'JOIN + IS NULL',
      expected_columns: ['cuenta_id', 'nombre_empresa'],
      check_order: true,
      passed: false,
      attempts_count: 1,
      failed_attempts: 1,
      last_sql: 'SELECT 1;',
      reference_solution: null,
      explanation: null,
    },
  ],
};

describe('Módulo de Entrevistas Técnicas SQL', () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  it('invita a iniciar sesión cuando el usuario es invitado', () => {
    const onOpenAuth = vi.fn();
    render(
      <InterviewsLobbyView
        isAuthenticated={false}
        templates={[]}
        sessions={[]}
        onStartTemplate={vi.fn()}
        onOpenSession={vi.fn()}
        onOpenAuth={onOpenAuth}
      />
    );
    expect(screen.getByText(/Simulacros de Entrevistas Técnicas SQL/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Iniciar sesión para comenzar/i }));
    expect(onOpenAuth).toHaveBeenCalledTimes(1);
  });

  it('formatea el reloj MM:SS y aplica alerta visual cuando quedan <= 300s', () => {
    const { rerender } = render(<InterviewTimerBadge remainingSeconds={1800} />);
    expect(screen.getByText('30:00')).toBeInTheDocument();

    rerender(<InterviewTimerBadge remainingSeconds={299} />);
    expect(screen.getByText('04:59')).toBeInTheDocument();
    expect(screen.getByLabelText('Tiempo restante').className).toContain('text-amber');
  });

  it('oculta pistas y botón de solución durante una sesión activa', () => {
    render(
      <ThemeProvider>
        <InterviewSessionWorkspace
          session={MOCK_SESSION_IN_PROGRESS}
          activeChallengeIndex={0}
          draftSql="SELECT 1;"
          remainingSeconds={1680}
          isExecuting={false}
          executionStatus="IDLE"
          resultColumns={[]}
          resultRows={[]}
          isTrialResult={false}
          onSelectChallenge={vi.fn()}
          onChangeSql={vi.fn()}
          onRunQuery={vi.fn()}
          onSubmitChallenge={vi.fn()}
          onFinishSession={vi.fn()}
        />
      </ThemeProvider>
    );

    expect(screen.getByText(/Cuentas Enterprise activas sin Account Manager/i)).toBeInTheDocument();
    expect(screen.getByText(/Esquema interview_saas/i)).toBeInTheDocument();
    expect(screen.queryByText(/Ver solución/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Desbloquear pista/i)).not.toBeInTheDocument();
  });

  it('muestra calificación simple, feedback de tiempo, fallos y solución de referencia en post-mortem', () => {
    const completedSession: InterviewSessionDetail = {
      ...MOCK_SESSION_IN_PROGRESS,
      status: 'completed',
      score: 100,
      passed_count: 1,
      total_challenges: 1,
      elapsed_seconds: 340,
      remaining_seconds: 0,
      time_feedback: 'Completaste la sesión en 5m 40s de 30m 00s (19% del tiempo disponible).',
      overall_feedback: 'Aprobaste los 1 retos con 1 intento(s) fallido(s).',
      challenges: [
        {
          ...MOCK_SESSION_IN_PROGRESS.challenges[0],
          passed: true,
          feedback_note: 'Resuelto en 5m 40s tras 1 intento(s) fallido(s).',
          reference_solution: 'SELECT cuenta_id, nombre_empresa FROM cuentas;',
          explanation: 'Uso correcto de IS NULL.',
        },
      ],
    };

    render(
      <InterviewPostMortemView
        session={completedSession}
        onBackToLobby={vi.fn()}
        onRetryTemplate={vi.fn()}
      />
    );

    expect(screen.getByText('100/100')).toBeInTheDocument();
    expect(screen.getByText(/Completaste la sesión en 5m 40s/i)).toBeInTheDocument();
    expect(screen.queryByText('SELECT cuenta_id, nombre_empresa FROM cuentas;')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Ver solución de referencia/i }));
    expect(screen.getByText('SELECT cuenta_id, nombre_empresa FROM cuentas;')).toBeInTheDocument();
  });

  it('requiere mantener pulsado 1500ms para finalizar la entrevista', () => {
    vi.useFakeTimers();
    try {
      const onFinishSession = vi.fn();
      render(
        <ThemeProvider>
          <InterviewSessionWorkspace
            session={MOCK_SESSION_IN_PROGRESS}
            activeChallengeIndex={0}
            draftSql="SELECT 1;"
            remainingSeconds={1680}
            isExecuting={false}
            executionStatus="IDLE"
            resultColumns={[]}
            resultRows={[]}
            isTrialResult={false}
            onSelectChallenge={vi.fn()}
            onChangeSql={vi.fn()}
            onRunQuery={vi.fn()}
            onSubmitChallenge={vi.fn()}
            onFinishSession={onFinishSession}
          />
        </ThemeProvider>
      );

      const finishBtn = screen.getByRole('button', {
        name: /Mantén pulsado para finalizar entrevista/i,
      });

      fireEvent.pointerDown(finishBtn);
      vi.advanceTimersByTime(800);
      fireEvent.pointerUp(finishBtn);
      vi.advanceTimersByTime(1000);
      expect(onFinishSession).not.toHaveBeenCalled();

      fireEvent.pointerDown(finishBtn);
      vi.advanceTimersByTime(1500);
      expect(onFinishSession).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('muestra notas de calidad AST y botón de repaso curricular en el post-mortem', () => {
    const onSelectTrack = vi.fn();
    render(
      <InterviewPostMortemView
        session={{
          ...MOCK_SESSION_IN_PROGRESS,
          status: 'completed',
          score: 0,
          passed_count: 0,
          total_challenges: 1,
          challenges: [
            {
              ...MOCK_SESSION_IN_PROGRESS.challenges[0],
              passed: false,
              failed_attempts: 1,
              last_sql: 'SELECT * FROM cuentas;',
              quality_notes: ['Evita SELECT * en entrevistas: proyecta explícitamente las columnas requeridas.'],
              recommended_track_slug: 'relational-sql',
              recommended_module_label: 'LEFT JOIN y Detección de Ausencias',
            },
          ],
        }}
        onBackToLobby={vi.fn()}
        onRetryTemplate={vi.fn()}
        onSelectTrack={onSelectTrack}
      />
    );

    expect(screen.getByText(/Calidad de consulta \(AST\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Evita SELECT \*/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Repasar: LEFT JOIN y Detección de Ausencias/i }));
    expect(onSelectTrack).toHaveBeenCalledWith('relational-sql');
  });
});
