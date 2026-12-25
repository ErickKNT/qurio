import React, { useState, useEffect } from 'react';
import { Skeleton } from '@/components/atoms';
import {
  Terminal,
  Clock,
  AlertOctagon,
  HelpCircle,
  CheckCircle2,
  Zap,
  ArrowRight,
  Table as TableIcon,
  GitCompare,
  Unlock,
  Lock,
  Maximize2,
  Minimize2,
  Download,
  RefreshCw,
  Lightbulb,
  BookOpen,
} from 'lucide-react';
import { ColumnInfo, DiffResult, IndexPlanComparison } from '@/types';
import { Badge } from '@/components/atoms/Badge/Badge';
import { Button } from '@/components/atoms/Button/Button';
import { exportResultsAsCsv, exportResultsAsJson } from '@/lib/exportResults';
import { formatSqlProse } from '@/lib/format';
import { cn } from '@/lib/utils';

export interface DataGridResultsProps {
  status: 'IDLE' | 'LOADING' | 'SUCCESS' | 'ERROR' | 'FAILED';
  executionTimeMs?: number;
  rowCount?: number;
  columns?: ColumnInfo[] | string[];
  rows?: any[][];
  error?: string;
  diff?: DiffResult;
  message?: string;
  xpAwarded?: number;
  onNextExercise?: () => void;
  nextExerciseLabel?: string;
  isPlayground?: boolean;
  failedAttemptsCount?: number;
  isSolutionRevealed?: boolean;
  onOpenRevealModal?: () => void;
  onOpenModuleGuide?: () => void;
  onRetry?: () => void;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  indexPlan?: IndexPlanComparison | null;
  className?: string;
}

export const DataGridResults: React.FC<DataGridResultsProps> = ({
  status,
  executionTimeMs = 0,
  rowCount = 0,
  columns = [],
  rows = [],
  error,
  diff,
  message,
  xpAwarded,
  onNextExercise,
  nextExerciseLabel = 'Siguiente Reto',
  isPlayground = false,
  failedAttemptsCount = 0,
  isSolutionRevealed = false,
  onOpenRevealModal,
  onOpenModuleGuide,
  onRetry,
  isExpanded = false,
  onToggleExpand,
  indexPlan,
  className,
}) => {
  const [activeTab, setActiveTab] = useState<'table' | 'diff'>('table');

  // Si no hay discrepancia (diff es undefined) o el resultado fue exitoso, la pestaña debe resolverse a 'table'
  const effectiveTab = !diff || status === 'SUCCESS' ? 'table' : activeTab;

  useEffect(() => {
    if (!diff || status === 'SUCCESS') {
      setActiveTab('table');
    }
  }, [diff, status]);

  // Normalizar columnas a objetos { name, type }
  const normalizedColumns = columns.map((c) => {
    if (typeof c === 'string') {
      return { name: c, type: 'column' };
    }
    return c;
  });

  return (
    <div className={cn('flex flex-col h-full w-full bg-surface select-none overflow-hidden', className)}>
      {/* 1. BARRA SUPERIOR DE HERRAMIENTAS Y PESTAÑAS */}
      <div className="h-9 px-4 bg-surface-dim border-b border-border-subtle flex items-center justify-between shrink-0 font-mono text-xs">
        <div className="flex items-center gap-2">
          {/* Pestaña: Tabla de Datos Devueltos */}
          <button
            type="button"
            onClick={() => setActiveTab('table')}
            className={cn(
              'flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-medium transition-colors',
              effectiveTab === 'table'
                ? 'bg-surface-card text-content-primary border border-border-subtle shadow-sm'
                : 'text-content-muted hover:text-content-primary hover:bg-surface-card/50'
            )}
          >
            <TableIcon className="w-3.5 h-3.5 text-cyan-accent" />
            <span>Resultados de tu Consulta</span>
            {status !== 'IDLE' && status !== 'LOADING' && (
              <span className="ml-1 px-1.5 py-0.2 text-[10px] rounded-full bg-surface-hover text-content-secondary">
                {rowCount} {rowCount === 1 ? 'fila' : 'filas'}
              </span>
            )}
          </button>

          {/* Pestaña: Comparativa Semántica (disponible si hay diff) */}
          {diff && (
            <button
              type="button"
              onClick={() => setActiveTab('diff')}
              className={cn(
                'flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-medium transition-colors',
                effectiveTab === 'diff'
                  ? 'bg-amber-streak/15 text-amber-streak border border-amber-streak/30 shadow-sm'
                  : 'text-amber-streak/80 hover:text-amber-streak hover:bg-surface-card/50'
              )}
            >
              <GitCompare className="w-3.5 h-3.5" />
              <span>Comparativa Semántica</span>
              <span className="w-1.5 h-1.5 rounded-full bg-amber-streak animate-pulse" />
            </button>
          )}
        </div>

        {/* Métricas y Estado */}
        <div className="flex items-center gap-3 text-[11px]">
          {status === 'SUCCESS' && (
            <div className="flex items-center gap-2">
              <Badge variant="emerald" size="sm" dot>
                {isPlayground ? 'EJECUTADO' : 'SOLUCIÓN VÁLIDA'}
              </Badge>
              <span className="flex items-center gap-1 text-emerald">
                <Clock className="w-3 h-3" />
                {executionTimeMs.toFixed(1)}ms
              </span>
            </div>
          )}

          {status === 'FAILED' && (
            <div className="flex items-center gap-2">
              <Badge variant="amber" size="sm" dot>
                DISCREPANCIA
              </Badge>
              <span className="flex items-center gap-1 text-content-muted">
                <Clock className="w-3 h-3" />
                {executionTimeMs.toFixed(1)}ms
              </span>
            </div>
          )}

          {status === 'ERROR' && (
            <Badge variant="error" size="sm" dot>
              ERROR DE EJECUCIÓN
            </Badge>
          )}

          {isPlayground && status === 'SUCCESS' && rows.length > 0 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  exportResultsAsCsv(
                    normalizedColumns.map((c) => c.name),
                    rows
                  )
                }
                title="Exportar resultados a CSV"
                aria-label="Exportar resultados a CSV"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-border-subtle/70 bg-surface-card/60 text-content-muted hover:text-content-primary hover:border-cyan-accent/50 transition-colors"
              >
                <Download className="w-3 h-3" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  exportResultsAsJson(
                    normalizedColumns.map((c) => c.name),
                    rows
                  )
                }
                title="Exportar resultados a JSON"
                aria-label="Exportar resultados a JSON"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-border-subtle/70 bg-surface-card/60 text-content-muted hover:text-content-primary hover:border-cyan-accent/50 transition-colors"
              >
                <Download className="w-3 h-3" />
                <span>JSON</span>
              </button>
            </div>
          )}

          {onToggleExpand && (
            <button
              type="button"
              onClick={onToggleExpand}
              title={isExpanded ? 'Restaurar tamaño del panel' : 'Expandir tabla de resultados'}
              aria-label={isExpanded ? 'Restaurar tamaño del panel' : 'Expandir tabla de resultados'}
              className="hidden lg:inline-flex items-center gap-1 px-2 py-1 rounded-md border border-border-subtle/70 bg-surface-card/60 text-content-muted hover:text-content-primary hover:border-primary/40 transition-colors"
            >
              {isExpanded ? (
                <>
                  <Minimize2 className="w-3 h-3" />
                  <span>Restaurar</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3 h-3" />
                  <span>Expandir</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* 2. BANNER DE RETO SUPERADO (SOLO EN MODO RETO/EJERCICIO, NUNCA EN PLAYGROUND) */}
      {indexPlan && status !== 'LOADING' && (
        <div className="px-4 py-2 bg-surface-card/70 border-b border-border-subtle flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono shrink-0">
          <span className="text-content-muted uppercase tracking-wider text-[10px]">
            Plan de ejecución
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-surface-dim border border-border-subtle text-content-secondary">
              Antes: {indexPlan.before_node}
            </span>
            <ArrowRight className="w-3 h-3 text-content-muted" />
            <span
              className={cn(
                'px-2 py-0.5 rounded border',
                indexPlan.uses_index
                  ? 'bg-emerald/10 border-emerald/30 text-emerald'
                  : 'bg-amber-streak/10 border-amber-streak/30 text-amber-streak'
              )}
            >
              Después: {indexPlan.after_node}
              {indexPlan.index_used ? ` (${indexPlan.index_used})` : ''}
            </span>
          </div>
        </div>
      )}

      {status === 'SUCCESS' && !isPlayground && (
        <div className="px-4 py-1.5 bg-emerald/10 border-b border-emerald/30 flex items-center justify-between shrink-0 qurio-banner-enter">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-full bg-emerald/20 flex items-center justify-center shrink-0 qurio-celebration-icon">
              <CheckCircle2 className="w-4 h-4 text-emerald" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-xs font-bold font-mono text-content-primary">
                Reto superado
              </span>
              {xpAwarded !== undefined && xpAwarded > 0 && (
                <span className="text-xs font-mono font-bold text-amber-streak flex items-center gap-1">
                  <Zap className="w-3 h-3 fill-amber-streak" />
                  +{xpAwarded} XP
                </span>
              )}
              <span className="hidden md:inline text-[11px] text-content-secondary">
                Tu consulta obtuvo el resultado esperado.
              </span>
            </div>
          </div>

          {onNextExercise && (
            <Button
              variant="emerald"
              size="sm"
              onClick={onNextExercise}
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
            >
              {nextExerciseLabel}
            </Button>
          )}
        </div>
      )}

      {/* 2B. AVISO DE EJECUCIÓN EXPLORATORIA (SIN EVALUAR) */}
      {status === 'SUCCESS' && isPlayground && message && (
        <div className="px-4 py-1.5 bg-cyan-accent/10 border-b border-cyan-accent/20 flex items-center gap-2 text-[11px] font-mono text-cyan-600 dark:text-cyan-accent shrink-0 animate-fadeIn">
          <Terminal className="w-3.5 h-3.5 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {/* 3. CONTENIDO PRINCIPAL: TABLA O COMPARATIVA */}
      <div className="flex-1 overflow-auto bg-canvas relative">
        {status === 'IDLE' && (
          <div className="h-full flex flex-col items-center justify-center p-6 text-center text-content-muted">
            <Terminal className="w-8 h-8 mb-2 text-content-muted/60" />
            <p className="text-sm font-medium text-content-secondary">
              Listo para ejecutar en PostgreSQL
            </p>
            <p className="text-xs text-content-muted mt-1 max-w-sm">
              Escribe tu consulta SQL arriba y presiona <kbd className="px-1.5 py-0.5 rounded bg-surface-card border border-border-subtle text-content-primary font-mono text-[11px]">⌘↵</kbd> para ejecutar y ver los resultados en esta tabla.
            </p>
          </div>
        )}

        {status === 'LOADING' && (
          <div role="status" className="h-full flex flex-col p-4 gap-3">
            <div className="flex items-center gap-2 text-xs font-mono text-content-secondary">
              <Skeleton variant="circle" className="w-2.5 h-2.5 shrink-0" />
              <span>Ejecutando consulta en PostgreSQL (límite: 2,000 ms)...</span>
            </div>
            <div className="rounded-xl border border-border-subtle/60 overflow-hidden">
              <div className="grid grid-cols-4 gap-3 px-4 py-2.5 bg-surface-dim border-b border-border-subtle/60">
                <Skeleton variant="text" className="w-20" />
                <Skeleton variant="text" className="w-24" />
                <Skeleton variant="text" className="w-16" />
                <Skeleton variant="text" className="w-20" />
              </div>
              <div className="divide-y divide-border-subtle/40">
                {[0, 1, 2, 3, 4].map((row) => (
                  <div key={row} className="grid grid-cols-4 gap-3 px-4 py-2.5">
                    <Skeleton variant="text" className="w-14" />
                    <Skeleton variant="text" className="w-32" />
                    <Skeleton variant="text" className="w-20" />
                    <Skeleton variant="text" className="w-24" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {status === 'ERROR' && (
          <div className="p-4 m-4 rounded-xl bg-surface-card border border-error/40 flex flex-col gap-2 animate-fadeIn font-mono">
            <div className="flex items-center gap-2 text-error text-xs font-bold uppercase tracking-wider">
              <AlertOctagon className="w-4 h-4 shrink-0" />
              <span>Fallo en la ejecución de la consulta</span>
            </div>
            <pre className="text-xs text-error/90 bg-canvas/70 p-3 rounded-lg border border-border-subtle whitespace-pre-wrap break-words leading-relaxed">
              {error || 'Error desconocido al procesar la sentencia en el motor SQL.'}
            </pre>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] text-content-muted">
                💡 Revisa la sintaxis de las palabras reservadas, comas y nombres exactos de las columnas en el esquema.
              </span>
              {onRetry && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onRetry}
                  leftIcon={<RefreshCw className="w-3 h-3" />}
                  className="shrink-0"
                >
                  Reintentar consulta
                </Button>
              )}
            </div>

            {/* Asistente pedagógico tras intentos fallidos */}
            {!isPlayground && !isSolutionRevealed && (
              <div className="pt-2 border-t border-border-subtle/40 flex items-center justify-between text-xs mt-1">
                {failedAttemptsCount >= 2 ? (
                  <div className="flex items-center justify-between w-full gap-2 flex-wrap">
                    <span className="text-[11px] text-amber-streak">
                      Acumulaste {failedAttemptsCount} intentos fallidos. Ya tienes disponible la solución oficial.
                    </span>
                    <div className="flex items-center gap-2 flex-wrap">
                      {onOpenModuleGuide && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={onOpenModuleGuide}
                          leftIcon={<BookOpen className="w-3 h-3 text-cyan-accent" />}
                          className="text-[11px] shrink-0"
                        >
                          Ver Guía del módulo (sin penalización)
                        </Button>
                      )}
                      {onOpenRevealModal && (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={onOpenRevealModal}
                          leftIcon={<Unlock className="w-3 h-3" />}
                          className="text-[11px] bg-amber-streak text-canvas font-bold hover:bg-amber-streak/90 border-transparent shrink-0"
                        >
                          Ver Solución Oficial
                        </Button>
                      )}
                    </div>
                  </div>
                ) : (
                  <span className="text-[11px] text-content-muted flex items-center gap-1.5">
                    <Lock className="w-3 h-3 text-content-muted" />
                    Intento {failedAttemptsCount}/2 fallido (solución disponible al 2° intento fallido).
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {/* PESTAÑA DIFF (COMPARATIVA SEMÁNTICA) */}
        {effectiveTab === 'diff' && diff && (
          <div className="p-4 m-4 rounded-xl bg-surface-card border border-amber-streak/40 flex flex-col gap-3 animate-fadeIn font-mono">
            <div className="flex items-center gap-2 text-amber-streak text-xs font-bold uppercase tracking-wider">
              <HelpCircle className="w-4 h-4 shrink-0" />
              <span>Detalle de la Discrepancia Semántica</span>
            </div>

            <p className="text-xs text-content-primary leading-relaxed font-sans">
              {formatSqlProse(diff.reason)}
            </p>

            {message && (
              <p className="text-[11px] text-content-secondary italic">
                {message}
              </p>
            )}

            {diff.diagnostic_hint && (
              <div className="p-3 rounded-lg bg-cyan-accent/10 border border-cyan-accent/30 flex items-start gap-2.5">
                <Lightbulb className="w-4 h-4 text-cyan-accent shrink-0 mt-0.5" />
                <div className="flex flex-col gap-0.5">
                  <span className="text-[10px] uppercase tracking-wider font-mono font-bold text-cyan-accent">
                    Diagnóstico sugerido
                  </span>
                  <p className="text-xs font-sans text-content-primary leading-relaxed">
                    {formatSqlProse(diff.diagnostic_hint)}
                  </p>
                </div>
              </div>
            )}

            {/* Asistente pedagógico tras discrepancias reiteradas */}
            {!isPlayground && !isSolutionRevealed && failedAttemptsCount >= 2 && onOpenRevealModal && (
              <div className="p-2.5 rounded-lg bg-amber-streak/10 border border-amber-streak/30 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-amber-streak">
                  <Unlock className="w-4 h-4 shrink-0" />
                  <span className="text-[11px] font-sans">
                    ¿Te resulta difícil ajustar la discrepancia? Puedes consultar la solución oficial para aprenderla (otorgará 0 XP).
                  </span>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={onOpenRevealModal}
                  leftIcon={<Unlock className="w-3 h-3" />}
                  className="text-xs bg-amber-streak text-canvas font-bold hover:bg-amber-streak/90 border-transparent shrink-0"
                >
                  Ver Solución
                </Button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-1 text-xs">
              <div className="p-3 rounded-lg bg-canvas border border-border-subtle">
                <span className="text-[10px] text-content-muted uppercase">Columnas esperadas por la consigna:</span>
                <div className="text-emerald font-semibold mt-1">{diff.expected_columns.join(', ') || 'N/A'}</div>
                <div className="text-[10px] text-content-muted mt-2">Filas esperadas: {diff.expected_row_count}</div>
              </div>

              <div className="p-3 rounded-lg bg-canvas border border-border-subtle">
                <span className="text-[10px] text-content-muted uppercase">Columnas devueltas por tu consulta:</span>
                <div className="text-amber-streak font-semibold mt-1">{diff.actual_columns.join(', ') || 'N/A'}</div>
                <div className="text-[10px] text-content-muted mt-2">Tus filas devueltas: {diff.actual_row_count}</div>
              </div>
            </div>

            {(diff.sample_expected_rows.length > 0 || diff.sample_actual_rows.length > 0) && (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 mt-1">
                <div className="rounded-lg bg-canvas border border-emerald/25 overflow-hidden">
                  <div className="px-3 py-1.5 bg-emerald/10 border-b border-emerald/20 text-[10px] font-mono uppercase tracking-wider text-emerald font-semibold">
                    Resultado esperado (muestra)
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse font-mono text-[11px]">
                      <thead className="bg-surface border-b border-border-subtle/60">
                        <tr>
                          {diff.expected_columns.map((col, idx) => (
                            <th key={idx} className="py-1.5 px-2.5 text-content-secondary font-semibold whitespace-nowrap">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle/30">
                        {diff.sample_expected_rows.length === 0 ? (
                          <tr>
                            <td colSpan={Math.max(1, diff.expected_columns.length)} className="py-3 px-2.5 text-content-muted italic text-center">
                              (sin filas)
                            </td>
                          </tr>
                        ) : (
                          diff.sample_expected_rows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((cell, cIdx) => (
                                <td key={cIdx} className="py-1.5 px-2.5 text-content-primary whitespace-nowrap">
                                  {cell === null ? <span className="italic text-content-muted">NULL</span> : String(cell)}
                                </td>
                              ))}
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="rounded-lg bg-canvas border border-amber-streak/25 overflow-hidden">
                  <div className="px-3 py-1.5 bg-amber-streak/10 border-b border-amber-streak/20 text-[10px] font-mono uppercase tracking-wider text-amber-streak font-semibold">
                    Tu resultado (muestra)
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse font-mono text-[11px]">
                      <thead className="bg-surface border-b border-border-subtle/60">
                        <tr>
                          {diff.actual_columns.map((col, idx) => (
                            <th key={idx} className="py-1.5 px-2.5 text-content-secondary font-semibold whitespace-nowrap">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle/30">
                        {diff.sample_actual_rows.length === 0 ? (
                          <tr>
                            <td colSpan={Math.max(1, diff.actual_columns.length)} className="py-3 px-2.5 text-content-muted italic text-center">
                              (sin filas)
                            </td>
                          </tr>
                        ) : (
                          diff.sample_actual_rows.map((row, rIdx) => {
                            const expectedRow = diff.sample_expected_rows[rIdx];
                            const differs =
                              expectedRow !== undefined &&
                              JSON.stringify(row) !== JSON.stringify(expectedRow);
                            return (
                              <tr key={rIdx} className={cn(differs && 'bg-amber-streak/10')}>
                                {row.map((cell, cIdx) => (
                                  <td key={cIdx} className="py-1.5 px-2.5 text-content-primary whitespace-nowrap">
                                    {cell === null ? <span className="italic text-content-muted">NULL</span> : String(cell)}
                                  </td>
                                ))}
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 flex-wrap mt-2">
              {!isPlayground && failedAttemptsCount >= 2 && onOpenModuleGuide && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onOpenModuleGuide}
                  leftIcon={<BookOpen className="w-3.5 h-3.5 text-cyan-accent" />}
                >
                  Ver Guía del módulo (sin penalización)
                </Button>
              )}
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setActiveTab('table')}
                leftIcon={<TableIcon className="w-3.5 h-3.5" />}
              >
                Ver Filas que Devolvió tu Query
              </Button>
            </div>
          </div>
        )}

        {/* PESTAÑA TABLA: RENDERIZADO TABULAR COMPLETO DE FILAS Y COLUMNAS */}
        {effectiveTab === 'table' && (status === 'SUCCESS' || status === 'FAILED') && (
          <div>
            {/* Aviso de discrepancia sutil cuando está en modo tabla con fallo */}
            {status === 'FAILED' && diff && (
              <div className="px-4 py-2 bg-amber-streak/10 border-b border-amber-streak/20 flex items-center justify-between text-xs font-mono text-amber-streak">
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{diff.reason}</span>
                </div>
                <button
                  onClick={() => setActiveTab('diff')}
                  className="text-[11px] underline font-bold shrink-0 hover:text-white"
                >
                  Ver Comparativa
                </button>
              </div>
            )}

            <table className="w-full text-left border-collapse font-mono text-xs">
              {/* Cabeceras de columnas */}
              <thead className="bg-surface sticky top-0 z-10 border-b border-border-subtle">
                <tr>
                  <th className="py-2.5 px-3 w-12 text-center text-content-muted border-r border-border-subtle text-[10px]">
                    #
                  </th>
                  {normalizedColumns.map((col, idx) => (
                    <th
                      key={idx}
                      className="py-2 px-3.5 text-content-primary font-semibold border-r border-border-subtle/50 last:border-r-0 whitespace-nowrap"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span>{col.name}</span>
                        <span className="text-[10px] text-cyan-accent font-normal font-mono opacity-80">
                          {col.type}
                        </span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>

              {/* Celdas de datos */}
              <tbody className="divide-y divide-border-subtle/40">
                {rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={normalizedColumns.length + 1}
                      className="py-8 text-center text-content-muted italic text-xs"
                    >
                      (0 filas devueltas por tu consulta)
                    </td>
                  </tr>
                ) : (
                  rows.map((row, rowIdx) => (
                    <tr
                      key={rowIdx}
                      className="hover:bg-surface-card/60 transition-colors group"
                    >
                      {/* Número de fila */}
                      <td className="py-2 px-3 text-center text-content-muted border-r border-border-subtle text-[11px] bg-surface-dim/40 group-hover:text-content-primary">
                        {rowIdx + 1}
                      </td>

                      {/* Valores de celda */}
                      {row.map((val, colIdx) => (
                        <td
                          key={colIdx}
                          className="py-2 px-3.5 text-content-primary border-r border-border-subtle/30 last:border-r-0 whitespace-nowrap"
                        >
                          {val === null ? (
                            <span className="inline-block px-1.5 py-0.2 rounded bg-surface-hover text-content-muted italic text-[10px]">
                              NULL
                            </span>
                          ) : typeof val === 'boolean' ? (
                            <span className={val ? 'text-emerald' : 'text-error'}>
                              {String(val)}
                            </span>
                          ) : typeof val === 'number' ? (
                            <span className="text-amber-streak">{val}</span>
                          ) : (
                            <span>{String(val)}</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
