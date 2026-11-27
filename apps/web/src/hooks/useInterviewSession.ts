import { useState, useEffect, useCallback } from 'react';
import { interviewApi } from '@/lib/interviewApi';
import {
  ColumnInfo,
  DiffResult,
  InterviewSessionDetail,
  InterviewSessionSummary,
  InterviewTemplateSummary,
} from '@/types';

const ACTIVE_INTERVIEW_STORAGE_KEY = 'qurio_active_interview_session_id';

export function useInterviewSession(isAuthenticated: boolean) {
  const [templates, setTemplates] = useState<InterviewTemplateSummary[]>([]);
  const [sessions, setSessions] = useState<InterviewSessionSummary[]>([]);
  const [activeSession, setActiveSession] = useState<InterviewSessionDetail | null>(null);
  const [activeChallengeIndex, setActiveChallengeIndex] = useState(0);
  const [draftSqlByChallenge, setDraftSqlByChallenge] = useState<Record<string, string>>({});
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  const [isLoadingLobby, setIsLoadingLobby] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [lobbyError, setLobbyError] = useState<string | null>(null);

  // Estado de resultados del reto activo
  const [executionStatus, setExecutionStatus] = useState<'IDLE' | 'SUCCESS' | 'PASSED' | 'FAILED' | 'ERROR'>('IDLE');
  const [executionTime, setExecutionTime] = useState<number | undefined>(undefined);
  const [rowCount, setRowCount] = useState<number | undefined>(undefined);
  const [resultColumns, setResultColumns] = useState<ColumnInfo[]>([]);
  const [resultRows, setResultRows] = useState<any[][]>([]);
  const [resultError, setResultError] = useState<string | undefined>(undefined);
  const [resultDiff, setResultDiff] = useState<DiffResult | undefined>(undefined);
  const [resultMessage, setResultMessage] = useState<string | undefined>(undefined);
  const [isTrialResult, setIsTrialResult] = useState(false);

  const resetResults = useCallback(() => {
    setExecutionStatus('IDLE');
    setExecutionTime(undefined);
    setRowCount(undefined);
    setResultColumns([]);
    setResultRows([]);
    setResultError(undefined);
    setResultDiff(undefined);
    setResultMessage(undefined);
    setIsTrialResult(false);
  }, []);

  const hydrateSession = useCallback((detail: InterviewSessionDetail) => {
    setActiveSession(detail);
    setRemainingSeconds(detail.remaining_seconds);
    setDraftSqlByChallenge((prev) => {
      const next = { ...prev };
      for (const ch of detail.challenges) {
        if (next[ch.id] === undefined) {
          next[ch.id] = ch.last_sql || '-- Escribe tu consulta SQL aquí\nSELECT ';
        }
      }
      return next;
    });
    if (detail.status === 'in_progress') {
      sessionStorage.setItem(ACTIVE_INTERVIEW_STORAGE_KEY, detail.id);
    } else {
      sessionStorage.removeItem(ACTIVE_INTERVIEW_STORAGE_KEY);
    }
  }, []);

  const refreshLobby = useCallback(async () => {
    if (!isAuthenticated) {
      setTemplates([]);
      setSessions([]);
      return;
    }
    setIsLoadingLobby(true);
    setLobbyError(null);
    try {
      const [tpls, hist] = await Promise.all([
        interviewApi.getTemplates(),
        interviewApi.getSessions(),
      ]);
      setTemplates(tpls);
      setSessions(hist);
    } catch (err: unknown) {
      setLobbyError(err instanceof Error ? err.message : 'No se pudo cargar el módulo de entrevistas.');
    } finally {
      setIsLoadingLobby(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshLobby();
  }, [refreshLobby]);

  // Recuperar sesión in_progress tras recargar página
  useEffect(() => {
    if (!isAuthenticated || activeSession) return;
    const savedId = sessionStorage.getItem(ACTIVE_INTERVIEW_STORAGE_KEY);
    if (!savedId) return;
    interviewApi
      .getSessionDetail(savedId)
      .then((detail) => {
        if (detail.status === 'in_progress') {
          hydrateSession(detail);
        } else {
          sessionStorage.removeItem(ACTIVE_INTERVIEW_STORAGE_KEY);
        }
      })
      .catch(() => {
        sessionStorage.removeItem(ACTIVE_INTERVIEW_STORAGE_KEY);
      });
  }, [isAuthenticated, activeSession, hydrateSession]);

  // Ticker de 1 segundo sincronizado contra expires_at del servidor
  useEffect(() => {
    if (!activeSession || activeSession.status !== 'in_progress') return;
    const targetMs = Date.parse(activeSession.expires_at);
    const updateTick = () => {
      const secs = Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
      setRemainingSeconds(secs);
      if (secs === 0) {
        interviewApi
          .getSessionDetail(activeSession.id)
          .then((detail) => {
            hydrateSession(detail);
            refreshLobby();
          })
          .catch(() => {});
      }
    };
    updateTick();
    const timer = window.setInterval(updateTick, 1000);
    return () => window.clearInterval(timer);
  }, [activeSession, hydrateSession, refreshLobby]);

  const startSession = useCallback(
    async (templateId: string) => {
      setIsStarting(true);
      setLobbyError(null);
      try {
        const detail = await interviewApi.startOrResumeSession(templateId);
        setActiveChallengeIndex(0);
        resetResults();
        hydrateSession(detail);
      } catch (err: unknown) {
        setLobbyError(err instanceof Error ? err.message : 'No se pudo iniciar el simulacro.');
      } finally {
        setIsStarting(false);
      }
    },
    [hydrateSession, resetResults]
  );

  const openSession = useCallback(
    async (sessionId: string) => {
      setIsStarting(true);
      setLobbyError(null);
      try {
        const detail = await interviewApi.getSessionDetail(sessionId);
        setActiveChallengeIndex(0);
        resetResults();
        hydrateSession(detail);
      } catch (err: unknown) {
        setLobbyError(err instanceof Error ? err.message : 'No se pudo abrir la sesión.');
      } finally {
        setIsStarting(false);
      }
    },
    [hydrateSession, resetResults]
  );

  const backToLobby = useCallback(() => {
    setActiveSession(null);
    resetResults();
    refreshLobby();
  }, [refreshLobby, resetResults]);

  const selectChallenge = useCallback(
    (index: number) => {
      setActiveChallengeIndex(index);
      resetResults();
    },
    [resetResults]
  );

  const updateDraftSql = useCallback((challengeId: string, sql: string) => {
    setDraftSqlByChallenge((prev) => ({ ...prev, [challengeId]: sql }));
  }, []);

  const runActiveQuery = useCallback(
    async (sqlOverride?: string) => {
      if (!activeSession || activeSession.status !== 'in_progress') return;
      const ch = activeSession.challenges[activeChallengeIndex];
      if (!ch) return;
      const sql = (sqlOverride ?? draftSqlByChallenge[ch.id] ?? '').trim();
      if (!sql) return;

      setIsExecuting(true);
      setIsTrialResult(true);
      try {
        const resp = await interviewApi.runQuery(activeSession.id, ch.id, sql);
        setRemainingSeconds(resp.remaining_seconds);
        const exec = resp.execution;
        setExecutionTime(exec.execution_time_ms);
        setRowCount(exec.row_count);
        setResultColumns(exec.columns);
        setResultRows(exec.rows);
        setResultDiff(undefined);
        if (exec.status === 'SUCCESS') {
          setExecutionStatus('SUCCESS');
          setResultError(undefined);
          setResultMessage(`Consulta ejecutada en interview_saas (${exec.row_count} filas).`);
        } else {
          setExecutionStatus('ERROR');
          setResultError(exec.error);
          setResultMessage(undefined);
        }
      } catch (err: unknown) {
        const status = (err as { status?: number })?.status;
        if (status === 409) {
          const detail = await interviewApi.getSessionDetail(activeSession.id);
          hydrateSession(detail);
          refreshLobby();
        } else {
          setExecutionStatus('ERROR');
          setResultError(err instanceof Error ? err.message : 'Error al ejecutar consulta.');
        }
      } finally {
        setIsExecuting(false);
      }
    },
    [activeSession, activeChallengeIndex, draftSqlByChallenge, hydrateSession, refreshLobby]
  );

  const submitActiveChallenge = useCallback(
    async (sqlOverride?: string) => {
      if (!activeSession || activeSession.status !== 'in_progress') return;
      const ch = activeSession.challenges[activeChallengeIndex];
      if (!ch) return;
      const sql = (sqlOverride ?? draftSqlByChallenge[ch.id] ?? '').trim();
      if (!sql) return;

      setIsExecuting(true);
      setIsTrialResult(false);
      try {
        const resp = await interviewApi.submitChallenge(activeSession.id, ch.id, sql);
        setRemainingSeconds(resp.remaining_seconds);
        const ev = resp.evaluation;
        setExecutionTime(ev.execution_time_ms);
        setResultColumns(ev.columns.map((name) => ({ name, type: 'text' })));
        setResultRows(ev.rows);
        setRowCount(ev.rows.length);
        setResultDiff(ev.diff);
        setResultError(ev.error);
        setResultMessage(ev.message);
        setExecutionStatus(ev.status === 'PASSED' ? 'PASSED' : ev.status === 'ERROR' ? 'ERROR' : 'FAILED');

        if (resp.session_completed && resp.session) {
          hydrateSession(resp.session);
          refreshLobby();
        } else {
          setActiveSession((prev) => {
            if (!prev) return prev;
            const updatedChallenges = prev.challenges.map((item) =>
              item.id === ch.id
                ? {
                    ...item,
                    passed: item.passed || resp.challenge_passed,
                    attempts_count: resp.attempts_count,
                    failed_attempts: resp.failed_attempts,
                    last_sql: sql,
                  }
                : item
            );
            const passedCount = updatedChallenges.filter((item) => item.passed).length;
            return {
              ...prev,
              passed_count: passedCount,
              score: Math.round((passedCount / Math.max(1, prev.total_challenges)) * 100),
              challenges: updatedChallenges,
            };
          });
        }
      } catch (err: unknown) {
        const status = (err as { status?: number })?.status;
        if (status === 409) {
          const detail = await interviewApi.getSessionDetail(activeSession.id);
          hydrateSession(detail);
          refreshLobby();
        } else {
          setExecutionStatus('ERROR');
          setResultError(err instanceof Error ? err.message : 'Error al evaluar el reto.');
        }
      } finally {
        setIsExecuting(false);
      }
    },
    [activeSession, activeChallengeIndex, draftSqlByChallenge, hydrateSession, refreshLobby]
  );

  const finishActiveSession = useCallback(async () => {
    if (!activeSession) return;
    setIsExecuting(true);
    try {
      const detail = await interviewApi.finishSession(activeSession.id);
      hydrateSession(detail);
      refreshLobby();
    } catch (err: unknown) {
      setLobbyError(err instanceof Error ? err.message : 'No se pudo finalizar la sesión.');
    } finally {
      setIsExecuting(false);
    }
  }, [activeSession, hydrateSession, refreshLobby]);

  return {
    templates,
    sessions,
    activeSession,
    activeChallengeIndex,
    draftSqlByChallenge,
    remainingSeconds,
    isLoadingLobby,
    isStarting,
    isExecuting,
    lobbyError,
    isSessionInProgress: activeSession?.status === 'in_progress',
    executionStatus,
    executionTime,
    rowCount,
    resultColumns,
    resultRows,
    resultError,
    resultDiff,
    resultMessage,
    isTrialResult,
    startSession,
    openSession,
    backToLobby,
    selectChallenge,
    updateDraftSql,
    runActiveQuery,
    submitActiveChallenge,
    finishActiveSession,
  };
}
