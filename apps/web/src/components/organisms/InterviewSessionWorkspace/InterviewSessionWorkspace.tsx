import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, ChevronDown, ChevronRight, Code, Database, Flag, ShieldAlert, Table } from 'lucide-react';
import { SplitResizeHandle } from '@/components/atoms/SplitResizeHandle/SplitResizeHandle';
import { Button } from '@/components/atoms/Button/Button';
import { Badge } from '@/components/atoms/Badge/Badge';
import { RadioTab } from '@/components/atoms/RadioTab/RadioTab';
import { InterviewChallengeStepper } from '@/components/molecules/InterviewChallengeStepper/InterviewChallengeStepper';
import { InterviewTimerBadge } from '@/components/molecules/InterviewTimerBadge/InterviewTimerBadge';
import { DataGridResults } from '@/components/organisms/DataGridResults/DataGridResults';
import { MonacoEditorPanel } from '@/components/organisms/MonacoEditorPanel/MonacoEditorPanel';
import { useResizableSplit } from '@/hooks/useResizableSplit';
import { INTERVIEW_SAAS_TABLES_SCHEMA } from '@/lib/interviewApi';
import { formatSqlProse } from '@/lib/format';
import { cn } from '@/lib/utils';
import { ColumnInfo, DiffResult, InterviewSessionDetail } from '@/types';

export interface InterviewSessionWorkspaceProps {
  session: InterviewSessionDetail;
  activeChallengeIndex: number;
  draftSql: string;
  remainingSeconds: number;
  isExecuting: boolean;
  executionStatus: 'IDLE' | 'SUCCESS' | 'PASSED' | 'FAILED' | 'ERROR';
  executionTime?: number;
  rowCount?: number;
  resultColumns: ColumnInfo[];
  resultRows: any[][];
  resultError?: string;
  resultDiff?: DiffResult;
  resultMessage?: string;
  isTrialResult: boolean;
  onSelectChallenge: (index: number) => void;
  onChangeSql: (sql: string) => void;
  onRunQuery: (sql?: string) => void;
  onSubmitChallenge: (sql?: string) => void;
  onFinishSession: () => void;
}

export const InterviewSessionWorkspace: React.FC<InterviewSessionWorkspaceProps> = ({
  session,
  activeChallengeIndex,
  draftSql,
  remainingSeconds,
  isExecuting,
  executionStatus,
  executionTime,
  rowCount,
  resultColumns,
  resultRows,
  resultError,
  resultDiff,
  resultMessage,
  isTrialResult,
  onSelectChallenge,
  onChangeSql,
  onRunQuery,
  onSubmitChallenge,
  onFinishSession,
}) => {
  const [isHoldingFinish, setIsHoldingFinish] = useState(false);
  const holdTimerRef = useRef<number | null>(null);
  const [openTable, setOpenTable] = useState<string>('cuentas');
  const [mobileTab, setMobileTab] = useState<'consigna' | 'editor' | 'resultados'>('consigna');
  const [isResultsExpanded, setIsResultsExpanded] = useState(false);
  const {
    splitContainerRef,
    isDraggingSplit,
    effectiveResultsPct,
    handleMouseDownSplit,
    handleResetSplit,
  } = useResizableSplit({
    storageKey: 'qurio_interview_results_pct',
    defaultPct: 48,
    isResultsExpanded,
    onToggleResultsExpanded: setIsResultsExpanded,
  });
  const challenge = session.challenges[activeChallengeIndex];

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const startHoldFinish = () => {
    if (isExecuting || holdTimerRef.current !== null) return;
    setIsHoldingFinish(true);
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      setIsHoldingFinish(false);
      onFinishSession();
    }, 1500);
  };

  const cancelHoldFinish = () => {
    clearHoldTimer();
    setIsHoldingFinish(false);
  };

  useEffect(() => {
    if (isExecuting) {
      cancelHoldFinish();
    }
  }, [isExecuting]);

  useEffect(() => {
    return () => clearHoldTimer();
  }, []);

  if (!challenge) return null;

  return (
    <div className="flex flex-1 min-h-0 flex-col overflow-hidden bg-canvas">
      {/* Cabecera enfocada de entrevista */}
      <header className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 border-b border-border-subtle/70 bg-surface-dim px-3 sm:px-4 py-2 sm:py-2.5 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Badge variant="cyan">{session.seniority}</Badge>
          <h1 className="truncate font-sans text-sm font-semibold text-content-primary">
            {session.template_title}
          </h1>
        </div>

        <InterviewChallengeStepper
          challenges={session.challenges}
          activeIndex={activeChallengeIndex}
          onSelect={onSelectChallenge}
        />

        <div className="flex items-center gap-2.5">
          <InterviewTimerBadge remainingSeconds={remainingSeconds} />
          <Button
            type="button"
            variant="outline"
            size="sm"
            isLoading={isExecuting}
            onPointerDown={startHoldFinish}
            onPointerUp={cancelHoldFinish}
            onPointerLeave={cancelHoldFinish}
            onPointerCancel={cancelHoldFinish}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
                e.preventDefault();
                startHoldFinish();
              }
            }}
            onKeyUp={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                cancelHoldFinish();
              }
            }}
            leftIcon={<Flag className="w-3.5 h-3.5 relative z-10" />}
            className={cn(
              'relative overflow-hidden select-none',
              isHoldingFinish && 'border-error/60 text-content-primary'
            )}
            aria-label="Mantén pulsado para finalizar entrevista"
          >
            <span
              aria-hidden="true"
              data-holding={isHoldingFinish ? 'true' : 'false'}
              className="qurio-hold-fill pointer-events-none absolute inset-0 bg-error/30"
            />
            <span className="relative z-10">
              {isHoldingFinish ? 'Mantén pulsado...' : 'Mantén para finalizar'}
            </span>
          </Button>
        </div>
      </header>

      {/* Pestañas apiladas para móvil (< lg) */}
      <div className="lg:hidden flex items-center justify-around gap-1 px-2 overflow-x-auto border-b border-border-subtle bg-surface-dim p-1.5 shrink-0">
        <RadioTab
          label="Consigna"
          icon={<BookOpen className="w-3.5 h-3.5" />}
          active={mobileTab === 'consigna'}
          onClick={() => setMobileTab('consigna')}
        />
        <RadioTab
          label="Editor SQL"
          icon={<Code className="w-3.5 h-3.5" />}
          active={mobileTab === 'editor'}
          onClick={() => setMobileTab('editor')}
        />
        <RadioTab
          label="Resultados"
          icon={<Table className="w-3.5 h-3.5" />}
          active={mobileTab === 'resultados'}
          onClick={() => setMobileTab('resultados')}
        />
      </div>

      {/* Workspace 30 / 70 */}
      <div className="flex flex-1 min-h-0 flex-col overflow-hidden lg:flex-row">
        {/* Panel izquierdo: Consigna + Esquema interview_saas (sin pistas ni solución) */}
        <aside
          className={cn(
            'flex w-full min-h-0 shrink-0 flex-col overflow-y-auto border-b border-border-subtle/60 bg-surface-dim/40 p-4 sm:p-5 lg:w-[32%] xl:w-[30%] lg:border-b-0 lg:border-r',
            mobileTab !== 'consigna' && 'hidden lg:flex'
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-mono text-cyan-accent">
              Reto {challenge.order} de {session.total_challenges} • {challenge.skill_tag}
            </span>
            {challenge.failed_attempts > 0 && !challenge.passed && (
              <span className="text-[11px] font-mono text-amber">
                {challenge.failed_attempts} fallo(s)
              </span>
            )}
          </div>

          <h2 className="mt-2 font-sans text-lg font-bold text-content-primary">
            {challenge.title}
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-content-secondary">
            {formatSqlProse(challenge.prompt)}
          </p>

          <div className="mt-4 rounded-lg border border-border-subtle/60 bg-surface-card/60 p-3">
            <p className="text-[11px] font-mono uppercase text-content-muted">
              Columnas esperadas
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {challenge.expected_columns.map((col) => (
                <code
                  key={col}
                  className="rounded bg-surface-dim px-1.5 py-0.5 text-xs font-mono text-cyan-accent"
                >
                  {col}
                </code>
              ))}
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2 rounded-lg border border-border-subtle/50 bg-surface-card/40 px-3 py-2 text-[11px] text-content-muted">
            <ShieldAlert className="h-3.5 w-3.5 text-amber shrink-0" />
            <span>Modo entrevista: pistas, solución y búsqueda rápida (⌘K) deshabilitadas.</span>
          </div>

          {/* Esquema interview_saas */}
          <div className="mt-6 space-y-2">
            <div className="flex items-center gap-2 text-xs font-mono font-semibold text-content-primary">
              <Database className="h-3.5 w-3.5 text-cyan-accent" />
              <span>Esquema interview_saas (6 tablas)</span>
            </div>
            <div className="divide-y divide-border-subtle/40 rounded-lg border border-border-subtle/60 bg-surface-card/50">
              {INTERVIEW_SAAS_TABLES_SCHEMA.map((tbl) => {
                const isOpen = openTable === tbl.tableName;
                return (
                  <div key={tbl.tableName}>
                    <button
                      type="button"
                      onClick={() => setOpenTable(isOpen ? '' : tbl.tableName)}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-mono hover:bg-surface-dim/50"
                    >
                      <span className="font-semibold text-content-primary">{tbl.tableName}</span>
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-content-muted">
                        {tbl.rowCount} filas
                        {isOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="border-t border-border-subtle/40 bg-surface-dim/40 px-3 py-2 space-y-1">
                        {tbl.columns.map((col) => (
                          <div key={col.name} className="flex items-center justify-between text-[11px] font-mono">
                            <span className="text-content-primary">
                              {col.name}
                              {col.isPrimary ? ' [PK]' : col.isForeign ? ' [FK]' : ''}
                            </span>
                            <span className="text-content-muted">{col.type}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Panel derecho: Monaco + DataGridResults redimensionable */}
        <section
          ref={splitContainerRef}
          style={{ '--results-split': `${effectiveResultsPct}%` } as React.CSSProperties}
          className={cn(
            'flex flex-1 min-h-0 min-w-0 flex-col overflow-hidden bg-canvas',
            isDraggingSplit && 'select-none',
            mobileTab === 'consigna' && 'hidden lg:flex'
          )}
        >
          <div
            className={cn(
              'flex-1 min-h-[140px] flex flex-col overflow-hidden',
              mobileTab === 'resultados' && 'hidden lg:flex'
            )}
          >
            <MonacoEditorPanel
              value={draftSql}
              onChange={onChangeSql}
              onRunTrial={(sql) => {
                if (window.innerWidth < 1024) setMobileTab('resultados');
                onRunQuery(sql);
              }}
              onExecute={(sql) => {
                if (window.innerWidth < 1024) setMobileTab('resultados');
                onSubmitChallenge(sql);
              }}
              isLoading={isExecuting}
              isSubmitMode={true}
              submitLabel="Enviar reto"
              schemaTables={INTERVIEW_SAAS_TABLES_SCHEMA}
              tabLabel={`${challenge.id}.sql`}
            />
          </div>

          <SplitResizeHandle
            isDragging={isDraggingSplit}
            onMouseDown={handleMouseDownSplit}
            onDoubleClick={handleResetSplit}
          />

          <div
            className={cn(
              'flex-1 lg:flex-none lg:h-[var(--results-split)] min-h-[180px] bg-surface flex flex-col overflow-hidden transition-[height] duration-150 ease-out',
              isDraggingSplit && 'transition-none',
              mobileTab === 'editor' && 'hidden lg:flex'
            )}
          >
            <DataGridResults
              status={executionStatus === 'PASSED' ? 'SUCCESS' : executionStatus}
              isPlayground={isTrialResult}
              executionTimeMs={executionTime}
              rowCount={rowCount}
              columns={resultColumns}
              rows={resultRows}
              error={resultError}
              diff={resultDiff}
              message={resultMessage}
              isExpanded={isResultsExpanded}
              onToggleExpand={() => setIsResultsExpanded((prev) => !prev)}
            />
          </div>
        </section>
      </div>
    </div>
  );
};
